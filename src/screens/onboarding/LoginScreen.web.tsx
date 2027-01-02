import { router } from 'expo-router';
import { useState } from 'react';
import { ConsumerAuthView } from '@/shared/consumer/ConsumerAuthView';
import { loginReturnPath, oauthUrl, type ConsumerProvider } from '@/shared/consumer/authNavigation';
import { getSocialToken, SocialAuthCancelledError } from '@/shared/domain/auth/socialAuth';
import { useSocialLogin } from '@/shared/domain/auth/auth.queries';
import { API_URL } from '@/shared/lib/env';
import { inShell, useShellInfo } from '@/shell/bridgeClient';
import { track } from '@/shared/lib/analytics';
import { beginBrowserLogin } from '@/shared/lib/browserLogin';
import { ReviewLoginForm } from './components/ReviewLoginForm';
export function LoginScreen({intro=false,revealed=true}:{intro?:boolean;revealed?:boolean}) {
  const shell=useShellInfo();const login=useSocialLogin();const [busy,setBusy]=useState(false);
  const [error,setError]=useState(()=>typeof location!=='undefined'&&new URLSearchParams(location.search).has('login_error')?'로그인에 실패했어요. 다시 시도해 주세요.':'');
  async function onProvider(provider:ConsumerProvider) {
    if(busy)return;setBusy(true);setError('');track('login_start',{method:provider});
    if(!inShell()) {beginBrowserLogin(provider);location.assign(oauthUrl(API_URL,provider,new URL(loginReturnPath('/home',true),location.origin).href));return;}
    try {const {token,name}=await getSocialToken(provider);await login.mutateAsync({provider,accessToken:token,name});router.replace(loginReturnPath('/home',true) as never);}
    catch(e) {if(!(e instanceof SocialAuthCancelledError))setError('로그인에 실패했어요. 잠시 후 다시 시도해 주세요.');}
    finally {setBusy(false);}
  }
  return <ConsumerAuthView splash={intro&&!revealed} apple={shell?.platform==='ios'} busy={busy} error={error} onProvider={onProvider} onBrowse={()=>router.replace('/home')} onClose={intro?undefined:()=>router.replace('/home')} footer={<ReviewLoginForm disabled={busy}/>}/>;
}
