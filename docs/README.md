# Syak 프론트엔드 — 구현 명세

이 폴더는 `syakFE`(소비자 앱)에서 **구현한 기능의 기술 명세**를 모은다.
화면/기능을 구현하거나 크게 바꿀 때마다 해당 문서를 **함께 작성·갱신**한다. (CLAUDE.md 규칙)

## 아키텍처

![Syak 소비자 앱 아키텍처](diagrams/architecture.png)

인터랙티브 버전(노드별 소스 링크·확대·테마): [diagrams/architecture.html](diagrams/architecture.html) — 로컬에서 브라우저로 연다.

- **한 코드베이스, 두 빌드**: 웹은 `index.ts` → expo-router 화면을 정적 export해 Vercel(`app.themuselab.kr`)에 배포하고, 앱은 `index.native.tsx` → `ShellApp` → `WebViewShell`이 그 웹을 웹뷰로 띄운다.
- **브리지**: 웹이 `bridgeClient`로 `postMessage` 요청(소셜 로그인·위치·푸시 권한/토큰·외부 앱 열기)을 보내면 셸이 네이티브로 처리해 같은 id로 응답하고, 알림 탭은 `navigate` 이벤트로 넘긴다(`src/shell/bridge.types.ts`).
- **데이터·세션**: 웹이 `apiFetch` + React Query로 백엔드(`api.themuselab.kr/api/v1`)를 호출하고, 세션은 HttpOnly 쿠키(401이면 refresh 후 재시도). 소셜 로그인은 셸이 SDK 토큰만 받고 서버 로그인은 웹이 직접 한다.
- **푸시**: 셸이 Expo 푸시 토큰을 발급 → 웹이 백엔드에 등록 → 백엔드가 Expo Push(APNs·FCM)로 발송.

## 문서 종류 (평평한 구조 — 커지면 폴더로 분리)
- **[app-resume-2026-12-08.md](./app-resume-2026-12-08.md)**: 앱 복귀 복구·알림함·이미지 로딩 개선과 네이티브 재빌드 범위.
- **[store-release-2026-11-08.md](./store-release-2026-11-08.md)**: iOS 1.0.1 (33) 심사 제출, Android 기존 패키지 정합성 수정·빌드·비공개 테스트 준비 현황.
- **기능별 구현 명세** (`<기능>.md`): 그 기능을 무엇을/어디에/어떻게 만들었는지 + 남은 작업. 기능마다 1파일.
- **[troubleshooting.md](./troubleshooting.md)**: 겪은 오류·문제와 해결(증상→원인→해결). 한 파일에 **최신 항목을 맨 위로** 누적.
- **[decisions.md](./decisions.md)**: 주요 기술 결정과 이유. "왜 이렇게 했지?"를 빠르게 확인.
- **[vercel-deploy.md](./vercel-deploy.md)**: 앱 웹 빌드의 Vercel 배포 설정(빌드 명령·환경변수·도메인·네이버 지도 등록).
- **[webview-migration.md](./webview-migration.md)**: RN → 웹뷰 전환 계획(결정·단계·리스크). 전환 작업 전에 먼저 읽는다.
- **[dev-build.md](./dev-build.md)**: 네이티브(소셜 로그인 등) 실기기 dev build 셋업·재현 절차(EAS·카카오 콘솔·키해시·백엔드 도커).

> 한 파일이 ~300~500줄을 넘거나 갈래가 확연히 달라지면 그때 폴더로 쪼갠다. (미리 폴더부터 만들지 않음)

## 기능 명세 목록
Hackle A/B 테스트·기기 ID·운영 스위치·KPI: [hackle-growth.md](hackle-growth.md).

| 문서 | 내용 | 상태 |
|---|---|---|
| [onboarding.md](./onboarding.md) | 스플래시·로그인·로그인 실패 (온보딩) | UI 완료 / 백엔드 연동 대기 |
| [home.md](./home.md) | 홈(지도뷰) — 검색·칩·필터·바텀시트·매장목록 | 실시간 데이터(4만 매장) + 서버 필터(q·정렬·8종·slot_date) 완료 / 시간필터는 백엔드 슬롯 API 수정 대기 |
| [shop-detail.md](./shop-detail.md) | 샵 상세 — 헤더·캐러셀·탭(스크롤스파이)·빈자리·메뉴·정보·리뷰·예약바 | 실데이터(메뉴·리뷰·도로명·다중사진) 완료 / 빈자리는 백엔드 슬롯 API 수정 대기 |
| [notification.md](./notification.md) | 알림 목록 + 비회원 로그인 유도 모달 | UI 완료 / 백엔드 연동 대기 |
| [slot-alert.md](./slot-alert.md) | 빈자리 알림 신청 — 홈 카드·상세 "예약 가능 시간"·알림 설정 시트·알림함 신청 현황(편집) | FE 완료(2026-10-29) / BE API 병행 개발 중 |
| [my.md](./my.md) | 마이페이지 — 프로필·알림 설정 토글·반경 슬라이더·로그인/로그아웃 | UI 완료 / 백엔드 연동 대기 |
| [favorite.md](./favorite.md) | 즐겨찾기 목록 — 카테고리 칩·매장 카드·빈 상태 | 구현 완료(favorites + shopId별 상세 병렬) |
| [account.md](./account.md) | 계정 관리 — 닉네임·연결된 계정·회원 탈퇴 | 탈퇴 완료 / 닉네임 저장은 BE PATCH 배포 대기 |
| [auth.md](./auth.md) | 인증 — 소셜 로그인·세션 확인·로그아웃·토큰 갱신 | 카카오 실기기 완료 · 네이버 코드 완료(키·빌드 대기) · 애플 코드 완료(iOS 빌드·애플 개발자 설정 대기) |
| [analytics.md](./analytics.md) | GA4 계측 — 웹 gtag(앱은 웹뷰라 같은 코드), www와 같은 속성 `G-Q0WLLSMTXM` + `platform` 구분. 이벤트 명세표(발생 조건·파라미터·중복 제거·발생 파일) | 완료(2026-11-01) / 종료 상태 알림 탭 `push_opened`는 셸 변경 후속 |

## 관련 참고
- 디자인 원본: `designs/`(페이지별 캡처) + `designs/design.pen`(pencil)
- 백엔드 API 계약: `../syakBE/docs/`
- 프로젝트 규칙·스택·폴더 구조: [`../CLAUDE.md`](../CLAUDE.md)
- [mac-local-build.md](mac-local-build.md) — 맥에서 iOS 로컬 빌드(`--local`)·제출 런북, 인증 파일 이관 절차
- [관심 동네](interest-region.md) — 동네 직접 설정(홈 시작 위치·빈자리 알림), GPS 서버 전송 제거
