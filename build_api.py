import hashlib
import hmac
import ipaddress
import json
import os
import re
import secrets
import sqlite3
from http.cookies import SimpleCookie, CookieError
import unicodedata
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parent
DATABASE = Path(os.environ.get("RAVENSWATCHER_DB", ROOT / ".data" / "builds.sqlite3"))
API_ONLY = os.environ.get("RAVENSWATCHER_API_ONLY") == "1"
IP_KEY = os.environ.get("RAVENSWATCHER_IP_KEY")
BODY_LIMIT = 16384
BUILD_LIMIT = 10000
PAGE_SIZE = 10
DAILY_LIMIT = 30
IP_LIMIT = 1000
KST = timezone(timedelta(hours=9))
BUILD_ROUTE = re.compile(r"/api/builds/([1-9][0-9]{0,17})(/vote|/edit|/delete)?")
SCHEMA = """
CREATE TABLE IF NOT EXISTS builds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    memo TEXT NOT NULL,
    data TEXT NOT NULL,
    votes INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS popular_builds ON builds(votes DESC, id DESC);
CREATE TABLE IF NOT EXISTS publish_limits (
    ip TEXT PRIMARY KEY,
    day TEXT NOT NULL,
    daily INTEGER NOT NULL,
    total INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS votes (
    day TEXT NOT NULL,
    build_id INTEGER NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
    ip TEXT NOT NULL,
    PRIMARY KEY(day, build_id, ip)
);
CREATE INDEX IF NOT EXISTS votes_by_build ON votes(build_id);
CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value BLOB NOT NULL);
"""


class APIError(Exception):
    def __init__(self, status, code):
        self.status = status
        self.code = code


def connect():
    conn = sqlite3.connect(DATABASE, timeout=5)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def initialize():
    if API_ONLY and (not IP_KEY or len(IP_KEY) < 32):
        raise SystemExit("Set RAVENSWATCHER_IP_KEY to a stable random secret (32+ characters).")
    DATABASE.parent.mkdir(parents=True, exist_ok=True)
    with closing(connect()) as conn, conn:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.executescript(SCHEMA)
        conn.execute("BEGIN IMMEDIATE")
        if "owner" not in {row["name"] for row in conn.execute("PRAGMA table_info(builds)")}:
            conn.execute("ALTER TABLE builds ADD COLUMN owner TEXT")
        conn.execute("INSERT OR IGNORE INTO settings VALUES ('local_ip_key', randomblob(32))")


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def load_catalog():
    assets = ROOT / "assets"
    objects = read_json(assets / "magical_objects" / "magicalObjects.json")
    melodies_file = assets / "melodies" / "melodies.json"
    melodies = read_json(melodies_file) if melodies_file.exists() else []
    catalog = {}
    for path in assets.glob("*/talents.json"):
        character = read_json(path)
        categories = {
            key: {str(item["id"]): item for item in character[key]}
            for key in ("startTalents", "talents", "ultimates", "ultimateTalents")
        }
        categories["magicalObjects"] = {str(item["id"]) for item in objects}
        if melodies:
            categories["melodies"] = {str(item["id"]) for item in melodies}
        catalog[path.parent.name] = categories
    return catalog


def clean_text(value, limit, multiline=False):
    if not isinstance(value, str):
        raise APIError(400, "invalid_text")
    value = unicodedata.normalize("NFC", value).replace("\r\n", "\n").strip()
    if len(value) > limit or any(
        unicodedata.category(char).startswith("C") and not (multiline and char == "\n")
        for char in value
    ):
        raise APIError(400, "invalid_text")
    return value


def validate(payload, catalog):
    name = clean_text(payload.get("name"), 40)
    memo = clean_text(payload.get("memo", ""), 300, multiline=True)
    data = payload.get("data")
    if not name or not isinstance(data, dict):
        raise APIError(400, "invalid_build")
    character = data.get("characterId")
    if not isinstance(character, str) or character not in catalog:
        raise APIError(400, "invalid_build")
    result = {"characterId": character}
    for category, allowed in catalog[character].items():
        items = data.get(category, [])
        if not isinstance(items, list) or len(items) > len(allowed):
            raise APIError(400, "invalid_build")
        seen = set()
        result[category] = []
        for item in items:
            item_id = item.get("id") if isinstance(item, dict) else None
            if not isinstance(item_id, str) or item_id not in allowed or item_id in seen:
                raise APIError(400, "invalid_build")
            seen.add(item_id)
            entry = {"id": item_id}
            if category == "magicalObjects":
                count = item.get("count")
                if type(count) is not int or not 1 <= count <= 99:
                    raise APIError(400, "invalid_build")
                entry["count"] = count
            result[category].append(entry)
    if not any(items for key, items in result.items() if key != "characterId"):
        raise APIError(400, "empty_build")
    return name, memo, result


def identify(handler, conn):
    ip = handler.client_address[0]
    if API_ONLY:
        ip = handler.headers.get("X-Ravenswatcher-IP", "")
    try:
        address = ipaddress.ip_address(ip)
    except ValueError:
        raise APIError(400, "invalid_ip") from None
    if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped:
        address = address.ipv4_mapped
    key = IP_KEY.encode() if IP_KEY else conn.execute(
        "SELECT value FROM settings WHERE name = 'local_ip_key'"
    ).fetchone()[0]
    return hmac.new(key, address.packed, hashlib.sha256).hexdigest()


def listing(conn, sort, day, ip, catalog, character, cursor=""):
    order = "b.votes DESC, b.id DESC" if sort == "popular" else "b.id DESC"
    conditions = []
    params = [day, ip]
    if character:
        conditions.append("json_extract(b.data, '$.characterId') = ?")
        params.append(character)
    if cursor:
        if sort == "popular":
            match = re.fullmatch(r"([0-9]{1,18}):([1-9][0-9]{0,17})", cursor)
            if not match:
                raise APIError(400, "invalid_cursor")
            cursor_votes, cursor_id = int(match[1]), int(match[2])
            conditions.append("(b.votes < ? OR (b.votes = ? AND b.id < ?))")
            params.extend((cursor_votes, cursor_votes, cursor_id))
        else:
            if not re.fullmatch(r"[1-9][0-9]{0,17}", cursor):
                raise APIError(400, "invalid_cursor")
            conditions.append("b.id < ?")
            params.append(int(cursor))
    where = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    params.append(PAGE_SIZE + 1)
    rows = conn.execute(f"""
        SELECT b.id, b.name, b.data, b.votes,
            EXISTS(SELECT 1 FROM votes WHERE day = ? AND build_id = b.id AND ip = ?) AS voted
        FROM builds b {where} ORDER BY {order} LIMIT ?
    """, params).fetchall()
    has_more = len(rows) > PAGE_SIZE
    rows = rows[:PAGE_SIZE]
    builds = []
    for row in rows:
        data = json.loads(row["data"])
        character_id = data["characterId"]
        assets = catalog.get(character_id, {})
        talents = []
        for category in ("startTalents", "talents", "ultimates", "ultimateTalents"):
            for selection in data.get(category, []):
                item = assets.get(category, {}).get(selection["id"])
                if item:
                    talents.append({key: item.get(key) for key in ("icon", "name", "name_en")})
        builds.append({"id": row["id"], "name": row["name"], "characterId": character_id,
                       "talents": talents, "votes": row["votes"], "voted": bool(row["voted"])})
    next_cursor = None
    if has_more and rows:
        last = rows[-1]
        next_cursor = f"{last['votes']}:{last['id']}" if sort == "popular" else str(last["id"])
    return {"builds": builds, "nextCursor": next_cursor}


def publish(conn, ip, day, validated, owner):
    name, memo, data = validated
    limits = conn.execute("SELECT * FROM publish_limits WHERE ip = ?", (ip,)).fetchone()
    daily = limits["daily"] if limits and limits["day"] == day else 0
    total = limits["total"] if limits else 0
    if total >= IP_LIMIT:
        raise APIError(429, "ip_limit")
    if daily >= DAILY_LIMIT:
        raise APIError(429, "daily_limit")
    conn.execute("""
        INSERT INTO publish_limits VALUES (?, ?, ?, ?)
        ON CONFLICT(ip) DO UPDATE SET day = excluded.day,
            daily = excluded.daily, total = excluded.total
    """, (ip, day, daily + 1, total + 1))
    inserted = conn.execute(
        "INSERT INTO builds(name, memo, data, owner) VALUES (?, ?, ?, ?)",
        (name, memo, json.dumps(data, ensure_ascii=False), owner),
    )
    conn.execute("""
        DELETE FROM builds WHERE id <= (
            SELECT id FROM builds ORDER BY id DESC LIMIT 1 OFFSET ?
        )
    """, (BUILD_LIMIT,))
    return {"id": inserted.lastrowid}


def vote(conn, build_id, ip, day):
    if not conn.execute("SELECT 1 FROM builds WHERE id = ?", (build_id,)).fetchone():
        raise APIError(404, "not_found")
    if not conn.execute(
        "INSERT OR IGNORE INTO votes VALUES (?, ?, ?)", (day, build_id, ip)
    ).rowcount:
        raise APIError(409, "already_voted")
    conn.execute("UPDATE builds SET votes = votes + 1 WHERE id = ?", (build_id,))
    return {"votes": conn.execute("SELECT votes FROM builds WHERE id = ?", (build_id,)).fetchone()[0]}


def serve_api(handler, catalog):
    status = 200
    cookie_name = "__Host-rw_owner" if API_ONLY else "rw_owner"
    cookies = SimpleCookie()
    try:
        cookies.load(handler.headers.get("Cookie", ""))
    except CookieError:
        cookies.clear()
    token = cookies[cookie_name].value if cookie_name in cookies else ""
    if not re.fullmatch(r"[0-9a-f]{64}", token):
        token = ""
    new_token = None
    owner = hashlib.sha256(token.encode()).hexdigest() if token else None
    try:
        url = urlsplit(handler.path)
        match = BUILD_ROUTE.fullmatch(url.path)
        collection = url.path == "/api/builds"
        method = handler.command
        if not collection and not match:
            raise APIError(404, "not_found")
        action = match[2] if match else None
        if method not in ("GET", "POST") or (method == "GET" and action) or (
            method == "POST" and not (collection or action)
        ):
            raise APIError(405, "method_not_allowed")
        if method == "POST":
            if handler.headers.get_content_type() != "application/json":
                raise APIError(415, "invalid_content_type")
            length = handler.headers.get("Content-Length", "")
            if not re.fullmatch(r"[0-9]{1,8}", length) or not 0 < int(length) <= BODY_LIMIT:
                raise APIError(413, "invalid_size")
            try:
                payload = json.loads(handler.rfile.read(int(length)))
            except (ValueError, RecursionError):
                raise APIError(400, "invalid_json") from None
            if not isinstance(payload, dict):
                raise APIError(400, "invalid_json")
            if collection or action == "/edit":
                validated = validate(payload, catalog)
        day = datetime.now(KST).date().isoformat()
        with closing(connect()) as conn, conn:
            if method == "POST":
                conn.execute("BEGIN IMMEDIATE")
                conn.execute("DELETE FROM votes WHERE day < ?", (day,))
                ip = identify(handler, conn)
                if collection:
                    if not owner:
                        new_token = secrets.token_hex(32)
                        owner = hashlib.sha256(new_token.encode()).hexdigest()
                    result = publish(conn, ip, day, validated, owner)
                    status = 201
                elif action in ("/edit", "/delete"):
                    build_id = int(match[1])
                    row = conn.execute("SELECT owner FROM builds WHERE id = ?", (build_id,)).fetchone()
                    if not row:
                        raise APIError(404, "not_found")
                    if not owner or row["owner"] != owner:
                        raise APIError(403, "not_owner")
                    if action == "/delete":
                        conn.execute("DELETE FROM builds WHERE id = ?", (build_id,))
                    else:
                        name, memo, data = validated
                        conn.execute("UPDATE builds SET name=?, memo=?, data=? WHERE id=?",
                                     (name, memo, json.dumps(data), build_id))
                    result = {"id": build_id}
                else:
                    result = vote(conn, int(match[1]), ip, day)
            elif collection:
                query = parse_qs(url.query)
                result = listing(conn, query.get("sort", ["recent"])[0], day, identify(handler, conn),
                                 catalog, query.get("character", [""])[0], query.get("cursor", [""])[0])
            else:
                row = conn.execute(
                    """SELECT id, name, memo, data, votes, owner = ? AS owned,
                              EXISTS(SELECT 1 FROM votes WHERE build_id = builds.id AND day = ? AND ip = ?) AS voted
                       FROM builds WHERE id = ?""",
                    (owner, day, identify(handler, conn), int(match[1]))
                ).fetchone()
                if not row:
                    raise APIError(404, "not_found")
                result = dict(row)
                result["owned"] = bool(result["owned"])
                result["data"] = json.loads(result["data"])
    except APIError as error:
        status, result = error.status, {"error": error.code}
    except sqlite3.Error as error:
        handler.log_error("SQLite error: %s", error)
        status, result = 503, {"error": "unavailable"}
    body = json.dumps(result, ensure_ascii=False).encode()
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    if status == 201 and new_token:
        secure = "; Secure" if API_ONLY else ""
        handler.send_header("Set-Cookie", f"{cookie_name}={new_token}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Strict{secure}")
    handler.send_header("Cache-Control", "no-store")
    handler.send_header("Content-Length", str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


def remove_build(build_id):
    with closing(connect()) as conn, conn:
        return bool(conn.execute("DELETE FROM builds WHERE id = ?", (build_id,)).rowcount)
