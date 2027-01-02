// 브라우저 소셜 로그인은 제공자 페이지로 이동했다 돌아온다. 그 사이 어떤 방식으로 시작했는지 적어 둔다.
const KEY = 'syak:analytics:pending-login';
const TTL_MS = 30 * 60 * 1000;

/** 콜백이 신규 가입이면 signup=1을 붙여 돌려보낸다. 라우터가 읽기 전에 확인하고 주소에서 지운다. */
function takeSignup(): boolean {
  if (typeof window === 'undefined' || !window.location?.href) return false;
  const url = new URL(window.location.href);
  // 실패로 돌아왔으면 지운다. 남겨 두면 나중의 세션 확인이 로그인 완료로 잡힌다.
  if (url.searchParams.has('login_error')) try { sessionStorage.removeItem(KEY); } catch { /* 저장소 차단 */ }
  if (!url.searchParams.has('signup')) return false;
  const created = url.searchParams.get('signup') === '1';
  url.searchParams.delete('signup');
  try { window.history.replaceState(window.history.state, '', url.href); } catch { /* 주소 정리는 선택 */ }
  return created;
}
const signedUp = takeSignup();

export function beginBrowserLogin(provider: string): void {
  try { sessionStorage.setItem(KEY, JSON.stringify({ method: provider, at: Date.now() })); } catch { /* 저장소 차단 */ }
}

export function takeBrowserLogin(): { provider: string; isNewUser: boolean } | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    const { method, at } = JSON.parse(raw);
    if (!['kakao', 'naver', 'apple'].includes(method) || Date.now() - at > TTL_MS) return null;
    return { provider: method, isNewUser: signedUp };
  } catch { return null; }
}
