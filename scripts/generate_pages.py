#!/usr/bin/env python3
"""Generate static compendium HTML pages, sitemap.xml, and robots.txt from JSON data."""

from __future__ import annotations

import html
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
GUIDES_DIR = ROOT / "guides"
SITE_URL = "https://build.ravenswatcher.click"
ADSENSE_CLIENT = "ca-pub-2832402680512876"

HERO_ORDER = [
    "scarlet",
    "the_piped_piper",
    "beowulf",
    "the_snow_queen",
    "aladdin",
    "melusine",
    "geppetto",
    "wukong",
    "carmilla",
    "romeo",
    "juliet",
    "merlin",
    "kintaro",
]

RARITY_LABELS = {
    "COMMON": ("일반", "Common"),
    "RARE": ("희귀", "Rare"),
    "EPIC": ("서사", "Epic"),
    "LEGENDARY": ("전설", "Legendary"),
    "CURSED": ("저주받음", "Cursed"),
}

RARITY_ORDER = ["COMMON", "RARE", "EPIC", "LEGENDARY", "CURSED"]

ABILITY_LABELS = [
    ("attack", "공격", "Attack"),
    ("power", "파워", "Power"),
    ("special", "특수", "Special"),
    ("defense", "방어", "Defense"),
    ("trait", "고유 능력", "Trait"),
    ("dash", "돌진", "Dash"),
    ("ultimate", "궁극기", "Ultimate"),
]
ABILITY_MAP = {tag: (ko, en) for tag, ko, en in ABILITY_LABELS}


def esc(value: str) -> str:
    return html.escape(value or "", quote=True)


def i18n_attrs(ko: str, en: str) -> str:
    return f'data-ko="{esc(ko)}" data-en="{esc(en)}"'


def format_description_html(raw: str, rarity_values: list) -> str:
    """Escape description text and replace {i} placeholders with colored .rv-group spans."""
    escaped = esc((raw or "").strip())
    for idx, values in enumerate(rarity_values or []):
        placeholder = "{" + str(idx) + "}"
        vals = [str(v) for v in values] if isinstance(values, list) else [str(values)]
        colored_parts = "/".join(
            f'<span class="rv-{min(i, 3)}">{esc(v)}</span>' for i, v in enumerate(vals)
        )
        data_vals = esc("|".join(vals))
        replacement = f'<span class="rv-group" data-values="{data_vals}">{colored_parts}</span>'
        escaped = escaped.replace(placeholder, replacement)
    escaped = re.sub(r"\{\d+\}", "", escaped)
    return escaped


def render_tag_badges(tags: list[str]) -> str:
    if not tags:
        return ""
    parts = []
    for tag in tags:
        ko, en = ABILITY_MAP.get(tag, (tag, tag))
        parts.append(f'<span class="tooltip-tag-badge" {i18n_attrs(ko, en)}>{esc(ko)}</span>')
    return " ".join(parts)


def adsense_head_snippet() -> str:
    return f"""    <!-- Google AdSense -->
    <meta name="google-adsense-account" content="{ADSENSE_CLIENT}" />
    <script
      async
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={ADSENSE_CLIENT}"
      crossorigin="anonymous"></script>"""


def render_header() -> str:
    return """      <header>
        <div class="icon-buttons">
          <icon-button id="dark-mode-toggle" aria-label="Toggle Dark Mode">
            <span id="dark-mode-toggle-icon" slot="icon"> ☾ </span>
          </icon-button>
          <icon-button id="lang-toggle" aria-label="Toggle Language">
            <span id="lang-toggle-icon" slot="icon" style="font-size: 0.6em; font-weight: bold;">KO</span>
          </icon-button>
          <icon-button>
            <a
              slot="icon"
              aria-label="Go to GitHub"
              href="https://github.com/nelpsos/ravenswatcher"
              target="_blank"
              rel="noopener noreferrer">
              <img
                src="/assets/github-mark-white.svg"
                alt="GitHub"
                class="github-icon" />
            </a>
          </icon-button>
        </div>
        <h1 class="header">
          <a href="/" id="header-logo" data-text="Ravenswatcher">Ravenswatcher</a>
        </h1>
      </header>"""


def render_nav(active: str) -> str:
    links = [
        ("/", "빌더", "Builder", "home"),
        ("/guides/", "도감", "Compendium", "guides"),
        ("/about.html", "소개", "About", "about"),
    ]
    items = []
    for href, ko, en, key in links:
        current = ' aria-current="page"' if key == active else ""
        items.append(f'        <a href="{href}"{current} {i18n_attrs(ko, en)}>{esc(ko)}</a>')
    return '      <nav class="site-nav" aria-label="주요 메뉴">\n' + "\n".join(items) + "\n      </nav>"


def render_footer() -> str:
    return """      <footer class="site-footer">
        <div class="site-footer-links">
          <a href="/about.html" data-ko="소개" data-en="About">소개</a>
          <a href="/privacy.html" data-ko="개인정보처리방침" data-en="Privacy Policy">개인정보처리방침</a>
          <a href="https://github.com/nelpsos/ravenswatcher" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
        <p class="site-footer-note" data-ko="문의는 Github에 남겨주세요." data-en="For inquiries, please leave an issue on GitHub.">문의는 Github에 남겨주세요.</p>
      </footer>"""


def render_filter_toolbar(*, show_rarity: bool = True, show_ability: bool = True) -> str:
    groups = []
    if show_rarity:
        groups.append(
            """          <div class="filter-group" id="rarity-filter-group">
            <span class="filter-label" id="rarity-filter-label" data-ko="등급 수치" data-en="Rarity Values">등급 수치</span>
            <div class="filter-buttons" id="rarity-filter-buttons">
              <button type="button" class="filter-btn rarity-btn active" data-rarity-idx="all" data-ko="전체" data-en="All">전체</button>
              <button type="button" class="filter-btn rarity-btn rarity-common" data-rarity-idx="0" data-ko="일반" data-en="Common">일반</button>
              <button type="button" class="filter-btn rarity-btn rarity-rare" data-rarity-idx="1" data-ko="희귀" data-en="Rare">희귀</button>
              <button type="button" class="filter-btn rarity-btn rarity-epic" data-rarity-idx="2" data-ko="서사" data-en="Epic">서사</button>
              <button type="button" class="filter-btn rarity-btn rarity-legendary" data-rarity-idx="3" data-ko="전설" data-en="Legendary">전설</button>
            </div>
          </div>"""
        )
    if show_ability:
        ability_btns = "\n".join(
            f'              <button type="button" class="filter-btn ability-btn" data-ability-tag="{tag}" {i18n_attrs(ko, en)}>{esc(ko)}</button>'
            for tag, ko, en in ABILITY_LABELS
        )
        groups.append(
            f"""          <div class="filter-group" id="ability-filter-group">
            <span class="filter-label" id="ability-filter-label" data-ko="능력 하이라이트" data-en="Highlight">능력 하이라이트</span>
            <div class="filter-buttons" id="ability-filter-buttons">
{ability_btns}
            </div>
          </div>"""
        )
    return '        <div id="filter-toolbar">\n' + "\n".join(groups) + "\n        </div>"


def render_page_shell(
    *,
    title_ko: str,
    title_en: str,
    description: str,
    canonical_path: str,
    active_nav: str,
    body_html: str,
    include_adsense: bool = True,
) -> str:
    canonical = f"{SITE_URL}{canonical_path}"
    ads_block = f"\n{adsense_head_snippet()}" if include_adsense else ""
    return f"""<!DOCTYPE html>
<html lang="ko" color-theme="dark" data-title-ko="{esc(title_ko)}" data-title-en="{esc(title_en)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{esc(title_ko)}</title>
    <meta name="description" content="{esc(description)}" />
    <link rel="canonical" href="{esc(canonical)}" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="{esc(title_ko)}" />
    <meta property="og:description" content="{esc(description)}" />
    <meta property="og:url" content="{esc(canonical)}" />
    <link rel="stylesheet" href="/css/styles.css" />
    <link rel="stylesheet" href="/css/pages.css" />
    <link rel="icon" href="/assets/favicon.ico" />{ads_block}
    <script src="/js/IconButton.js"></script>
    <script src="/js/FancyButton.js"></script>
    <script src="/js/static-page.js" defer></script>
  </head>
  <body>
    <template id="icon-button">
      <button class="icon-button">
        <span class="icon-container">
          <slot name="icon"></slot>
        </span>
        <span class="icon-background"></span>
      </button>
    </template>
    <template id="fancy-button">
      <button class="fancy-button">
        <span class="fancy-button-shadow"></span>
        <span class="fancy-button-edge"></span>
        <span class="fancy-button-front fancy-button-text">
          <slot name="text"></slot>
        </span>
      </button>
    </template>

    <div id="app">
{render_header()}

{render_nav(active_nav)}

      <main class="page-container">
{body_html}
      </main>

{render_footer()}
    </div>
  </body>
</html>
"""


def load_heroes() -> list[dict]:
    heroes = []
    for hero_id in HERO_ORDER:
        path = ASSETS / hero_id / "talents.json"
        if not path.exists():
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        data["id"] = hero_id
        heroes.append(data)
    return heroes


def render_talent_cards(hero_id: str, items: list[dict]) -> str:
    cards = []
    for item in items:
        icon = item.get("icon") or "icon.png"
        icon_src = f"/assets/{hero_id}/{icon}"
        name_ko = item.get("name") or ""
        name_en = item.get("name_en") or name_ko
        rv = item.get("rarityValue") or []
        desc_ko_html = format_description_html(item.get("description") or "", rv)
        desc_en_html = format_description_html(
            item.get("description_en") or item.get("description") or "", rv
        )
        tags = item.get("tags") or []
        tags_attr = esc(",".join(tags))
        badges_html = render_tag_badges(tags)
        cards.append(
            f"""          <article class="compendium-card" data-tags="{tags_attr}">
            <img src="{esc(icon_src)}" alt="{esc(name_ko)}" data-alt-ko="{esc(name_ko)}" data-alt-en="{esc(name_en)}" loading="lazy" width="50" height="50" />
            <div class="compendium-card-body">
              <div class="compendium-card-header">
                <h3 class="compendium-card-title" {i18n_attrs(name_ko, name_en)}>{esc(name_ko)}</h3>
                {badges_html}
              </div>
              <p class="compendium-card-desc" data-html-ko="{esc(desc_ko_html)}" data-html-en="{esc(desc_en_html)}">{desc_ko_html}</p>
            </div>
          </article>"""
        )
    return '        <div class="item-grid">\n' + "\n".join(cards) + "\n        </div>"


def generate_hero_page(hero: dict, all_heroes: list[dict]) -> str:
    hero_id = hero["id"]
    name_ko = hero.get("name", hero_id)
    name_en = hero.get("name_en", name_ko)

    sections = [
        ("시작 특성", "Starting Talents", "startTalents"),
        ("일반 특성", "Talents", "talents"),
        ("궁극기", "Ultimates", "ultimates"),
        ("궁극기 특성", "Ultimate Talents", "ultimateTalents"),
    ]

    section_blocks = []
    for sec_ko, sec_en, key in sections:
        items = hero.get(key) or []
        if not items:
            continue
        heading_ko = f"{sec_ko} ({len(items)})"
        heading_en = f"{sec_en} ({len(items)})"
        section_blocks.append(
            f"""        <section class="content-card">
          <h2 {i18n_attrs(heading_ko, heading_en)}>{esc(heading_ko)}</h2>
{render_talent_cards(hero_id, items)}
        </section>"""
        )

    other_links = "\n".join(
        f'          <a class="chip-link" href="/guides/{esc(h["id"])}.html" {i18n_attrs(h["name"], h.get("name_en", h["name"]))}>{esc(h["name"])}</a>'
        for h in all_heroes
        if h["id"] != hero_id
    )

    body = f"""        <nav class="breadcrumb" aria-label="경로">
          <a href="/" data-ko="홈" data-en="Home">홈</a>
          <span class="breadcrumb-sep">&rsaquo;</span>
          <a href="/guides/" data-ko="도감" data-en="Compendium">도감</a>
          <span class="breadcrumb-sep">&rsaquo;</span>
          <span class="breadcrumb-current" {i18n_attrs(name_ko, name_en)}>{esc(name_ko)}</span>
        </nav>

        <section class="hero-banner">
          <img src="/assets/{esc(hero_id)}/portrait.webp" alt="{esc(name_ko)}" data-alt-ko="{esc(name_ko)}" data-alt-en="{esc(name_en)}" width="76" height="76" />
          <div class="hero-banner-info">
            <h1 {i18n_attrs(name_ko, name_en)}>{esc(name_ko)}</h1>
            <a class="fancy-link" href="/characters/{esc(hero_id)}">
              <fancy-button background-color="blue">
                <span slot="text" {i18n_attrs(f"{name_ko} 빌더", f"{name_en} Builder")}>{esc(name_ko)} 빌더</span>
              </fancy-button>
            </a>
          </div>
        </section>

{render_filter_toolbar(show_rarity=True, show_ability=True)}

{chr(10).join(section_blocks)}

        <section class="content-card">
          <h2 data-ko="다른 영웅" data-en="Other Heroes">다른 영웅</h2>
          <div class="chip-group left">
{other_links}
          </div>
        </section>"""

    return render_page_shell(
        title_ko=f"{name_ko} 특성 도감 | Ravenswatcher",
        title_en=f"{name_en} Talents | Ravenswatcher",
        description=f"Ravenswatch {name_ko} 시작 특성, 일반 특성, 궁극기, 궁극기 특성 목록.",
        canonical_path=f"/guides/{hero_id}.html",
        active_nav="guides",
        body_html=body,
        include_adsense=True,
    )


def generate_guides_hub(heroes: list[dict], mo_count: int, melody_count: int) -> str:
    hero_cards = []
    for h in heroes:
        hid = h["id"]
        h_ko = h["name"]
        h_en = h.get("name_en", h_ko)
        hero_cards.append(
            f"""          <a class="hero-grid-card" href="/guides/{esc(hid)}.html">
            <img src="/assets/{esc(hid)}/portrait.webp" alt="{esc(h_ko)}" data-alt-ko="{esc(h_ko)}" data-alt-en="{esc(h_en)}" loading="lazy" width="72" height="72" />
            <strong {i18n_attrs(h_ko, h_en)}>{esc(h_ko)}</strong>
          </a>"""
        )

    body = f"""        <div class="page-header">
          <h1 data-ko="도감" data-en="Compendium">도감</h1>
        </div>

        <section class="content-card">
          <h2 {i18n_attrs(f"영웅 ({len(heroes)})", f"Heroes ({len(heroes)})")}>영웅 ({len(heroes)})</h2>
          <div class="hero-grid">
{chr(10).join(hero_cards)}
          </div>
        </section>

        <section class="content-card">
          <div class="compendium-shortcut-grid">
            <a class="compendium-shortcut-card" href="/guides/magical-objects.html">
              <img src="/assets/magical_objects/Icon_Object_Tamatebako.png" alt="마법 물체 도감" data-alt-ko="마법 물체 도감" data-alt-en="Magical Objects" width="56" height="56" />
              <strong {i18n_attrs(f"마법 물체 도감 ({mo_count})", f"Magical Objects ({mo_count})")}>마법 물체 도감 ({mo_count})</strong>
            </a>
            <a class="compendium-shortcut-card" href="/guides/melodies.html">
              <img src="/assets/melodies/hansel_and_gretel.png" alt="멜로디 도감" data-alt-ko="멜로디 도감" data-alt-en="Melodies" width="56" height="56" />
              <strong {i18n_attrs(f"멜로디 도감 ({melody_count})", f"Melodies ({melody_count})")}>멜로디 도감 ({melody_count})</strong>
            </a>
          </div>
        </section>"""

    return render_page_shell(
        title_ko="도감 | Ravenswatcher",
        title_en="Compendium | Ravenswatcher",
        description="Ravenswatch 13명 영웅의 특성 도감, 마법 물체 도감, 멜로디 도감.",
        canonical_path="/guides/",
        active_nav="guides",
        body_html=body,
        include_adsense=True,
    )


def generate_magical_objects_page(magical_objects: list[dict]) -> str:
    by_rarity: dict[str, list[dict]] = {r: [] for r in RARITY_ORDER}
    for obj in magical_objects:
        r = obj.get("rarity", "COMMON")
        by_rarity.setdefault(r, []).append(obj)

    rarity_sections = []
    for rarity in RARITY_ORDER:
        items = by_rarity.get(rarity, [])
        if not items:
            continue
        ko_label, en_label = RARITY_LABELS.get(rarity, (rarity, rarity))
        cards = []
        for obj in items:
            icon = obj.get("icon", "")
            name_ko = obj.get("name", "")
            name_en = obj.get("name_en", name_ko)
            desc_ko = obj.get("description", "")
            desc_en = obj.get("description_en", desc_ko)
            set_count = obj.get("set")
            set_ko = obj.get("setEffect") or ""
            set_en = obj.get("setEffect_en") or set_ko
            tags = obj.get("tags") or []
            tags_attr = esc(",".join(tags))
            badges_html = render_tag_badges(tags)
            set_html = ""
            if set_count and int(set_count) > 0 and set_ko:
                set_html = (
                    f'<div class="compendium-set-effect">'
                    f'<span class="inline-box set-count-badge">x{int(set_count)}</span>'
                    f'<span class="set-effect-text" {i18n_attrs(set_ko, set_en)}>{esc(set_ko)}</span>'
                    f"</div>"
                )
            cards.append(
                f"""          <article class="compendium-card" data-tags="{tags_attr}">
            <img src="/assets/magical_objects/{esc(icon)}" alt="{esc(name_ko)}" data-alt-ko="{esc(name_ko)}" data-alt-en="{esc(name_en)}" loading="lazy" width="50" height="50" />
            <div class="compendium-card-body">
              <div class="compendium-card-header">
                <h3 class="compendium-card-title" {i18n_attrs(name_ko, name_en)}>{esc(name_ko)}</h3>
                <span class="inline-box mo-rarity-{esc(rarity)}" {i18n_attrs(ko_label, en_label)}>{esc(ko_label)}</span>
                {badges_html}
              </div>
              <p class="compendium-card-desc" {i18n_attrs(desc_ko, desc_en)}>{esc(desc_ko)}</p>
              {set_html}
            </div>
          </article>"""
            )
        sec_ko = f"{ko_label} ({len(items)})"
        sec_en = f"{en_label} ({len(items)})"
        rarity_sections.append(
            f"""        <section class="content-card" id="rarity-{esc(rarity.lower())}">
          <h2 {i18n_attrs(sec_ko, sec_en)}>{esc(sec_ko)}</h2>
          <div class="item-grid">
{chr(10).join(cards)}
          </div>
        </section>"""
        )

    jump_links = "\n".join(
        f'          <a class="chip-link" href="#rarity-{r.lower()}" {i18n_attrs(f"{RARITY_LABELS[r][0]} ({len(by_rarity.get(r, []))})", f"{RARITY_LABELS[r][1]} ({len(by_rarity.get(r, []))})")}>{esc(RARITY_LABELS[r][0])} ({len(by_rarity.get(r, []))})</a>'
        for r in RARITY_ORDER
        if by_rarity.get(r)
    )

    body = f"""        <nav class="breadcrumb" aria-label="경로">
          <a href="/" data-ko="홈" data-en="Home">홈</a>
          <span class="breadcrumb-sep">&rsaquo;</span>
          <a href="/guides/" data-ko="도감" data-en="Compendium">도감</a>
          <span class="breadcrumb-sep">&rsaquo;</span>
          <span class="breadcrumb-current" data-ko="마법 물체 도감" data-en="Magical Objects">마법 물체 도감</span>
        </nav>

        <div class="page-header">
          <h1 data-ko="마법 물체 도감" data-en="Magical Objects">마법 물체 도감</h1>
          <div class="chip-group">
{jump_links}
          </div>
        </div>

{render_filter_toolbar(show_rarity=False, show_ability=True)}

{chr(10).join(rarity_sections)}"""

    return render_page_shell(
        title_ko="마법 물체 도감 | Ravenswatcher",
        title_en="Magical Objects | Ravenswatcher",
        description=f"Ravenswatch {len(magical_objects)}종 마법 물체 등급별 효과 및 세트 효과 도감.",
        canonical_path="/guides/magical-objects.html",
        active_nav="guides",
        body_html=body,
        include_adsense=True,
    )


def generate_melodies_page(melodies: list[dict]) -> str:
    note_values = sorted({int(m.get("notes", 0)) for m in melodies if m.get("notes")})
    note_filter_btns = [
        '              <button type="button" class="filter-btn melody-filter-btn active" data-notes-val="all" data-ko="전체" data-en="All">전체</button>'
    ]
    for n in note_values:
        note_filter_btns.append(
            f'              <button type="button" class="filter-btn melody-filter-btn" data-notes-val="{n}" {i18n_attrs(f"음표 {n}", f"Notes {n}")}>음표 {n}</button>'
        )

    slot_filter_btns = [
        '              <button type="button" class="filter-btn melody-filter-btn active" data-slot-val="all" data-ko="전체" data-en="All">전체</button>',
        '              <button type="button" class="filter-btn melody-filter-btn" data-slot-val="1" data-ko="악보 1" data-en="Sheet 1">악보 1</button>',
        '              <button type="button" class="filter-btn melody-filter-btn" data-slot-val="2" data-ko="악보 2" data-en="Sheet 2">악보 2</button>',
        '              <button type="button" class="filter-btn melody-filter-btn" data-slot-val="3" data-ko="악보 3" data-en="Sheet 3">악보 3</button>',
    ]

    cards = []
    for m in melodies:
        mid = m.get("id", "")
        name_ko = m.get("name", "")
        name_en = m.get("name_en", name_ko)
        effect_ko = m.get("effect", "")
        effect_en = m.get("effect_en", effect_ko)
        notes = int(m.get("notes", 0))
        slots = m.get("slot") or [False, False, False]
        active_slots = ",".join(str(i + 1) for i, ok in enumerate(slots) if ok)
        slots_html = "".join(
            f'<div class="melody-slot{" active" if is_active else ""}">♪</div>'
            for is_active in slots
        )
        notes_ko = f"음표 {notes}"
        notes_en = f"Notes {notes}"
        cards.append(
            f"""          <article class="compendium-card" data-notes="{notes}" data-slots="{esc(active_slots)}">
            <img src="/assets/melodies/{esc(mid)}.png" alt="{esc(name_ko)}" data-alt-ko="{esc(name_ko)}" data-alt-en="{esc(name_en)}" loading="lazy" width="50" height="50" />
            <div class="compendium-card-body">
              <div class="compendium-card-header">
                <h3 class="compendium-card-title" {i18n_attrs(name_ko, name_en)}>{esc(name_ko)}</h3>
                <span class="inline-box melody-notes-badge" {i18n_attrs(notes_ko, notes_en)}>{esc(notes_ko)}</span>
              </div>
              <p class="compendium-card-desc" {i18n_attrs(effect_ko, effect_en)}>{esc(effect_ko)}</p>
              <div class="melody-slots" aria-label="악보 슬롯">{slots_html}</div>
            </div>
          </article>"""
        )

    body = f"""        <nav class="breadcrumb" aria-label="경로">
          <a href="/" data-ko="홈" data-en="Home">홈</a>
          <span class="breadcrumb-sep">&rsaquo;</span>
          <a href="/guides/" data-ko="도감" data-en="Compendium">도감</a>
          <span class="breadcrumb-sep">&rsaquo;</span>
          <span class="breadcrumb-current" data-ko="멜로디 도감" data-en="Melodies">멜로디 도감</span>
        </nav>

        <div class="page-header">
          <h1 data-ko="멜로디 도감" data-en="Melodies">멜로디 도감</h1>
        </div>

        <section class="content-card melody-legend" aria-label="멜로디 안내">
          <div class="melody-legend-item">
            <span class="inline-box melody-notes-badge" data-ko="음표 n" data-en="Notes n">음표 n</span>
            <span data-ko="게임에서 음표 n개로 완성되는 멜로디" data-en="Melody completed with n notes in-game">게임에서 음표 n개로 완성되는 멜로디</span>
          </div>
          <div class="melody-legend-item">
            <span class="melody-slots inline-slots" aria-hidden="true">
              <span class="melody-slot active">♪</span>
              <span class="melody-slot">♪</span>
              <span class="melody-slot active">♪</span>
            </span>
            <span data-ko="악보 1 / 2 / 3 중 불이 들어온 악보에만 들어갈 수 있음" data-en="Can only be placed in the highlighted sheet (1 / 2 / 3)">악보 1 / 2 / 3 중 불이 들어온 악보에만 들어갈 수 있음</span>
          </div>
        </section>

        <div id="filter-toolbar">
          <div class="filter-group" id="melody-notes-filter-group">
            <span class="filter-label" data-ko="음표" data-en="Notes">음표</span>
            <div class="filter-buttons" id="melody-notes-filter-buttons">
{chr(10).join(note_filter_btns)}
            </div>
          </div>
          <div class="filter-group" id="melody-slot-filter-group">
            <span class="filter-label" data-ko="악보" data-en="Sheet">악보</span>
            <div class="filter-buttons" id="melody-slot-filter-buttons">
{chr(10).join(slot_filter_btns)}
            </div>
          </div>
        </div>

        <section class="content-card">
          <div class="item-grid">
{chr(10).join(cards)}
          </div>
          <p id="melody-empty-status" class="melody-empty-status" hidden data-ko="조건에 맞는 멜로디가 없습니다." data-en="No melodies match the selected filters.">조건에 맞는 멜로디가 없습니다.</p>
        </section>"""

    return render_page_shell(
        title_ko="멜로디 도감 | Ravenswatcher",
        title_en="Melodies | Ravenswatcher",
        description=f"Ravenswatch {len(melodies)}종 멜로디 효과, 필요 음표 수, 슬롯 조건 도감.",
        canonical_path="/guides/melodies.html",
        active_nav="guides",
        body_html=body,
        include_adsense=True,
    )


def generate_sitemap(urls: list[tuple[str, str]]) -> str:
    today = date.today().isoformat()
    entries = []
    for path, priority in urls:
        entries.append(
            f"""  <url>
    <loc>{esc(SITE_URL + path)}</loc>
    <lastmod>{today}</lastmod>
    <priority>{priority}</priority>
  </url>"""
        )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(entries)
        + "\n</urlset>\n"
    )


def main() -> None:
    GUIDES_DIR.mkdir(parents=True, exist_ok=True)

    heroes = load_heroes()
    magical_objects = json.loads(
        (ASSETS / "magical_objects" / "magicalObjects.json").read_text(encoding="utf-8")
    )
    melodies = json.loads(
        (ASSETS / "melodies" / "melodies.json").read_text(encoding="utf-8")
    )

    (GUIDES_DIR / "index.html").write_text(
        generate_guides_hub(heroes, len(magical_objects), len(melodies)),
        encoding="utf-8",
    )

    for hero in heroes:
        (GUIDES_DIR / f"{hero['id']}.html").write_text(
            generate_hero_page(hero, heroes),
            encoding="utf-8",
        )

    (GUIDES_DIR / "magical-objects.html").write_text(
        generate_magical_objects_page(magical_objects),
        encoding="utf-8",
    )

    (GUIDES_DIR / "melodies.html").write_text(
        generate_melodies_page(melodies),
        encoding="utf-8",
    )

    sitemap_urls: list[tuple[str, str]] = [
        ("/", "1.0"),
        ("/guides/", "0.9"),
        ("/guides/magical-objects.html", "0.9"),
        ("/guides/melodies.html", "0.8"),
    ]
    for hero in heroes:
        sitemap_urls.append((f"/guides/{hero['id']}.html", "0.8"))
    sitemap_urls.extend(
        [
            ("/about.html", "0.5"),
            ("/privacy.html", "0.3"),
        ]
    )

    (ROOT / "sitemap.xml").write_text(generate_sitemap(sitemap_urls), encoding="utf-8")
    (ROOT / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {SITE_URL}/sitemap.xml\n",
        encoding="utf-8",
    )

    print(
        f"Generated {len(heroes) + 3} compendium pages, sitemap.xml ({len(sitemap_urls)} URLs), and robots.txt"
    )


if __name__ == "__main__":
    main()
