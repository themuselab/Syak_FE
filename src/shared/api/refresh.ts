import { fetchWithTimeout } from './fetchWithTimeout';
import { ApiError, ErrorCode } from './errors';
import { API_URL } from '@/shared/lib/env';

// 동시에 여러 요청이 토큰 만료를 받아도 refresh 는 한 번만 실행한다 (single-flight).
let refreshPromise: Promise<boolean> | null = null;

export function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function doRefresh(): Promise<boolean> {
  const response = await fetchWithTimeout(
    `${API_URL}/auth/token/refresh`,
    { method: 'POST', credentials: 'include' },
    15_000,
  );
  if (response.status === 401) return false;
  if (!response.ok) {
    throw new ApiError(response.status, {
      code: ErrorCode.INTERNAL_ERROR,
      message: '로그인 상태를 확인할 수 없어요. 잠시 후 다시 시도해 주세요.',
    });
  }
  return true;
}
