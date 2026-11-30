# QA 녹화·재현

사람이 한 번 시연한 웹 흐름을 녹화해 두고, 그대로 다시 실행해 확인하는 도구.

## 준비

- `npm install` : 이 폴더에 Playwright 1.65.1 설치. 브라우저가 없으면 `npx playwright install chromium`

## 로그인

`npm run login <주소> [계정 이름]` → 뜨는 브라우저 창에서 직접 로그인하고 터미널에서 Enter (창은 자동으로 닫힘)

- 예: `npm run login https://dev.example.com tester`. 계정 이름을 빼면 `default`
- 끝나면 번호가 나옴 (예: `저장: 3번 = dev.example.com / tester`). 녹화·재현 때 이 번호를 씀
- 같은 사이트·같은 계정 이름으로 다시 로그인하면 번호는 그대로이고 로그인 상태만 새로 바뀜
- 목록 보기 : `npm run accounts`
- 로그인 상태는 `.auth/<사이트>/<계정 이름>.json`에 저장함. 서비스 쿠키와 저장소만 담고 비밀번호와 구글 계정 쿠키는 저장하지 않음
- `.auth/`는 로그인된 상태 그 자체이므로 공유·백업하지 않음

## 녹화·재현

1. 녹화 : `npm run record <흐름 이름> <로그인 번호> [시작 주소 또는 /경로]` → 뜨는 창에서 직접 시연하고 창을 닫음
   - 예: `npm run record search 3`, `npm run record search 3 /settings`
   - 시작 주소를 빼면 그 번호로 로그인할 때 쓴 주소에서 시작
   - 로그인 없이 녹화하려면 번호 대신 주소 : `npm run record home https://dev.example.com`
   - `recordings/<흐름 이름>/flow.spec.mjs`(재현 코드), `network.har`(시연 중 네트워크) 저장
   - 녹화가 끝나면 `network.har`에서 JSON 응답을 뽑아 `responses.json`에 저장함. 같은 요청을 여러 번 했으면 마지막 응답만 남김 (진행 상태를 반복 조회하는 API는 마지막 응답이 결과). 다시 뽑기 : `npm run extract <흐름 이름>`
   - `network.har`와 `responses.json`에는 쿠키·토큰이 들어가므로 공유하지 않음
   - 녹화 코드는 버튼·링크를 이름이 정확히 같은 것만 찾도록 고쳐 저장함
   - 한국어 입력은 녹화 창(WSL)에서 안 됨. Windows에서 복사해 Ctrl+V로 붙여 넣거나, 녹화 뒤 `flow.spec.mjs`의 `fill('...')` 글자를 고침
   - 재현할 때마다 흐름이 만드는 데이터(새로 만든 항목 등)가 쌓이므로 가끔 직접 지움
2. 재현 : `npm run replay <흐름 이름> [로그인 번호]` → 브라우저 창을 띄워 재현
   - 번호를 빼면 녹화할 때 쓴 계정으로 재현. 번호를 주면 그 계정으로 바꿔 재현 (같은 사이트 계정만)
   - 실제 서버로 실행함. 녹화 때 응답을 다시 쓰지 않음
   - 끝나면 브라우저의 최신 로그인 상태를 그 계정의 `.auth/` 파일에 다시 저장함. 토큰을 갱신할 때마다 이전 갱신 토큰을 무효로 만드는 서비스에서 다음 재현 때 로그인이 풀리지 않게 하려는 것
   - `out/replay/report/`에 보고서, `out/replay/results/`에 trace·영상·스크린샷 저장. 보기 : `npx playwright show-report out/replay/report`

## 폴더

- `src/` : 명령 코드 (`login`, `accounts`, `record`, `replay`, `extract`), 로그인 번호 목록을 다루는 `auth.mjs`, 녹화 코드를 재현용으로 고치는 `fix-recording.mjs`
- `playwright.config.mjs` : 재현 설정. Playwright가 루트에서 찾는 파일이라 루트에 둠
- `recordings/`, `.auth/`, `out/` : 녹화·로그인·재현 결과. 명령을 실행하면 생김. 사이트 주소·입력한 글·로그인 정보가 담기므로 Git에 올리지 않음
