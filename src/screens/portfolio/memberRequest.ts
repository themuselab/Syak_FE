import { apiFetch } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";
import { useAuthStore } from "@/shared/domain/auth/auth.store";
import type { MemberRequest } from "./useMemberData";
export const memberRequest: MemberRequest = async <T>(path: string, body?: object) => {
  try {
    return await apiFetch<T>(path, body ? { method: "PATCH", body } : {});
  } catch (error) {
    // apiFetch already tried to renew the session: a 401 here means it has ended.
    const { user, setUser } = useAuthStore.getState();
    if (user && error instanceof ApiError && error.status === 401) setUser(null);
    throw error;
  }
};
