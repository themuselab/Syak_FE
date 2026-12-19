import { track } from '@/shared/lib/analytics';
import { ApiError, ErrorCode } from '@/shared/api/errors';

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    track('api_error', { stage: 'network', error_code: controller.signal.aborted ? 'timeout' : 'network_error' });
    if (controller.signal.aborted) {
      throw new ApiError(0, {
        code: ErrorCode.TIMEOUT,
        message: '응답이 지연되고 있어요. 잠시 후 다시 시도해 주세요',
      });
    }
    throw new ApiError(0, {
      code: ErrorCode.NETWORK_ERROR,
      message: '네트워크에 연결할 수 없어요',
      details: { cause: e instanceof Error ? e.message : String(e) },
    });
  } finally {
    clearTimeout(timer);
  }
}
