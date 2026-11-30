# Ravenswatcher

[Ravenswatcher](http://build.ravenswatcher.click/)는 게임 [Ravenswatch](https://ravenswatch.com/en/)의 빌더 웹 애플리케이션입니다.

Ravenswatch는 [Steam](https://store.steampowered.com/app/2071280/Ravenswatch/), [Playstation](https://store.playstation.com/ko-kr/concept/10005682), [Xbox](https://www.xbox.com/ko-KR/games/store/ravenswatch/9P4NX9RD7FRG), [Nintendo Switch](https://www.nintendo.com/us/store/products/ravenswatch-switch/) 플랫폼에서 구매해 플레이할 수 있습니다. 정말 재밌으니 꼭 플레이해보세요!

## 기능

- 각 캐릭터의 특성과 궁극기의 툴팁을 확인할 수 있습니다.
- 마법 물체의 툴팁과 세트 효과를 확인할 수 있습니다.
- 원하는 빌드를 만들어볼 수 있습니다.
- 만든 빌드를 저장하고 불러올 수 있습니다.
  - 빌드와 메모는 서버에 공개 저장되며, 작성한 브라우저에서 수정하거나 삭제할 수 있습니다.
- 만든 빌드를 공유할 수 있습니다.

## 설치 및 실행

아래 커맨드로 이 프로젝트를 초기 설치 및 실행할 수 있습니다.

```bash
git clone https://github.com/yourusername/ravenswatcher.git
cd ravenswatcher
python ./http-server.py
```

이후 프로젝트 실행만 하실 때는, 아래 파이썬 커맨드만 입력하면 됩니다.

```bash
python ./http-server.py
```

## 오류 제보 및 문의

[이슈](https://github.com/nelpsos/ravenswatcher/issues) 페이지에 오류 제보, 문의, 기능 건의 등 편하게 남겨주세요.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## 후원

[![Buy me a game](assets/bmc_qr.png)](https://buymeacoffee.com/nelpsos)

여러분의 후원은 제 Ravenswatch 스킨 팩 구매에 사용됩니다.

## OCI에서 공개 빌드 운영

공개 빌드 API는 Python 3과 SQLite 표준 라이브러리를 사용합니다. 운영 nginx는
기존 정적 사이트를 계속 제공하고 `/api/` 요청만 로컬 Python 서비스로 전달합니다.
아래 예시의 `/opt/ravenswatcher`는 체크아웃 경로입니다. nginx 문서 루트에는
`index.html`, `404.html`, `ads.txt`, `about.html`, `privacy.html`, `robots.txt`, `sitemap.xml`, `assets/`, `css/`, `js/`, `guides/`만 배포합니다.
특성·마법 물체·멜로디 JSON 데이터를 수정한 뒤에는 `python scripts/generate_pages.py`를 실행해 정적 도감 페이지와 `sitemap.xml`을 갱신하세요.

### API 서비스

서비스 전용 계정 `ravenswatcher`를 만든 뒤, 루트만 읽을 수 있는
`/etc/ravenswatcher.env`에 다음 값을 설정합니다. IP 키는
`openssl rand -hex 32`로 한 번 생성하고 재시작과 배포 사이에 유지합니다.
키를 바꾸면 같은 IP도 다른 IP로 인식합니다.

```ini
RAVENSWATCHER_API_ONLY=1
RAVENSWATCHER_IP_KEY=<생성한 값>
RAVENSWATCHER_DB=/var/lib/ravenswatcher/builds.sqlite3
RAVENSWATCHER_PORT=8000
```

`/etc/systemd/system/ravenswatcher.service` 예시입니다.

```ini
[Unit]
Description=Ravenswatcher public builds
After=network.target

[Service]
User=ravenswatcher
WorkingDirectory=/opt/ravenswatcher
EnvironmentFile=/etc/ravenswatcher.env
StateDirectory=ravenswatcher
StateDirectoryMode=0700
ExecStart=/usr/bin/python3 /opt/ravenswatcher/http-server.py
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

`sudo systemctl daemon-reload` 후 `sudo systemctl enable --now ravenswatcher`로
서비스를 시작합니다. API 포트는 루프백에서만 수신합니다.

### nginx 연결

기존 HTTPS `server` 블록에 다음을 추가합니다. nginx가 접속 IP를 API에 전달하도록
헤더를 덮어씁니다. OCI 앞에 CDN이나 별도 프록시가 있다면 nginx에서 신뢰하는
프록시의 실제 IP 설정을 먼저 확인하세요.

```nginx
location /api/ {
    client_max_body_size 16k;
    proxy_pass http://127.0.0.1:8000;
    proxy_set_header X-Ravenswatcher-IP $remote_addr;
    proxy_read_timeout 10s;
}
```

`/characters/...` 직접 접속에 기존 SPA fallback이 필요합니다. 변경 후
`sudo nginx -t`와 `sudo systemctl reload nginx`를 실행하고, 사이트의
`/api/builds`가 JSON 목록을 반환하는지 확인합니다.

### 제한과 관리

- 공개 저장은 IP별 한국 시간 하루 30개, 누적 1,000개까지 가능합니다.
- 추천은 같은 IP에서 같은 빌드에 하루 한 번 가능합니다.
- 공개 빌드는 전체 10,000개까지 보관하며, 초과 시 가장 오래된 빌드부터 삭제합니다.
- 작성 권한은 브라우저의 HttpOnly 쿠키로 확인합니다. 쿠키를 삭제하거나 다른 브라우저를 사용하면 작성 권한을 사용할 수 없습니다. 이전에 작성자 정보 없이 저장한 빌드는 운영자가 관리할 수 있습니다.
- 제목은 40자, 메모는 300자까지입니다. 비어 있는 빌드는 공개할 수 없습니다.
- 부적절한 게시물은 공개 링크의 `build=` 뒤 번호로 삭제할 수 있습니다.

```sh
sudo -u ravenswatcher RAVENSWATCHER_DB=/var/lib/ravenswatcher/builds.sqlite3 \
  /usr/bin/python3 /opt/ravenswatcher/http-server.py --delete-build 123
```

삭제된 빌드의 링크는 더 이상 열리지 않습니다. 삭제해도 IP별 누적 저장 수는 유지됩니다.
IP는 API DB에 원문 대신 키가 있는 해시로 저장됩니다.
