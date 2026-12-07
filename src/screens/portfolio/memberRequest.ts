import { apiFetch } from "@/shared/api/client";
import type { MemberRequest } from "./useMemberData";
export const memberRequest: MemberRequest = <T>(path: string, body?: object) =>
  apiFetch<T>(path, body ? { method: "PATCH", body } : {});
