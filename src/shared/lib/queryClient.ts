import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { ApiError, ErrorCode } from '@/shared/api/errors';
import { useAuthStore } from '@/shared/domain/auth/auth.store';

// 인증 만료 흐름:
// - AUTH_TOKEN_EXPIRED → apiFetch가 자동 refresh 후 재시도(여기 안 옴).
// - refresh 실패 → apiFetch가 AUTH_REFRESH_INVALID로 변환해 던짐 → 여기서 한 번에 처리.
function handleGlobalError(error: unknown) {
  if (error instanceof ApiError && error.code === ErrorCode.AUTH_REFRESH_INVALID) {
    useAuthStore.getState().setUser(null);
    router.replace('/login');
  } else if (error instanceof ApiError && error.code === ErrorCode.AUTH_UNAUTHORIZED && useAuthStore.getState().user) {
    // 액세스 쿠키가 사라진 뒤 refresh까지 거절됨 → 로그인된 것처럼 남지 않게 비운다. 둘러보기는 계속할 수 있다.
    useAuthStore.getState().setUser(null);
  }
}

// 인증 계열 에러는 재시도해도 결과가 같으므로 재시도하지 않는다.
const NO_RETRY_CODES: string[] = [
  ErrorCode.AUTH_REFRESH_INVALID,
  ErrorCode.AUTH_UNAUTHORIZED,
  ErrorCode.AUTH_TOKEN_EXPIRED,
  ErrorCode.AUTH_INVALID_TOKEN,
];

// 캐시 정책은 백엔드 TTL과 무관하게 클라에서 정한다.
export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleGlobalError }),
  mutationCache: new MutationCache({ onError: handleGlobalError }),
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1분
      retry: (failureCount, error) => {
        if (error instanceof ApiError && NO_RETRY_CODES.includes(error.code)) return false;
        return failureCount < 1;
      },
    },
  },
});

// 로그아웃·세션 만료·다른 계정 로그인 등 어떤 경로로든 계정이 바뀌면 이전 계정의 캐시를 지운다.
useAuthStore.subscribe((state, previous) => {
  if (!previous.user || previous.user.id === state.user?.id) return;
  for (const key of ['favorites', 'notifications', 'user']) queryClient.removeQueries({ queryKey: [key] });
});
