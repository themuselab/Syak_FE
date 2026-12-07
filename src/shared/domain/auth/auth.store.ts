import { create } from 'zustand';
import type { AuthUser } from './auth.types';
import { getMe } from '../user/user.api';

// 클라이언트 세션 상태 (서버 데이터가 아닌 순수 클라 상태 → Zustand).
// 토큰은 HTTP-only 쿠키에 있으므로 여기서 다루지 않는다.
type AuthState = {
  user: AuthUser | null;
  status: 'loading' | 'authenticated' | 'guest' | 'error';
  ensureSession: (force?: boolean) => Promise<AuthUser | null>;
  setUser: (user: AuthUser | null) => void;
};

let pending: Promise<AuthUser | null> | null = null;
let version=0;
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  status: 'loading',
  setUser: (user) => {version++;set({ user, status: user ? 'authenticated' : 'guest' });},
  ensureSession: (force = false) => {
    if(pending) return pending;
    if(!force && get().status !== 'loading' && get().status !== 'error') return Promise.resolve(get().user);
    const requestedVersion=version;
    pending=getMe().then(user=>{if(version===requestedVersion)set({user,status:'authenticated'});return get().user;}).catch(error=>{
      if(version===requestedVersion)set({user:null,status:error?.status===401?'guest':'error'});return get().user;
    }).finally(()=>{pending=null;});
    return pending;
  },
}));
