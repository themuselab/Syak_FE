import { router } from 'expo-router';
import { useAuthStore } from './auth.store';
import { rememberReturn } from '@/shared/consumer/authNavigation';
import { useCallback } from 'react';
export function useDetailAccess() {
  const user=useAuthStore(s=>s.user);
  const status=useAuthStore(s=>s.status);
  const openDetail=useCallback(async (path: string, action: () => void) => {
    const member=await useAuthStore.getState().ensureSession();
    if(member) action();
    else {rememberReturn(path);router.push('/login');}
  },[]);
  return {user,status,openDetail};
}
