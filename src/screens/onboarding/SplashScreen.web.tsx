import { useEffect } from 'react';
import { router } from 'expo-router';
import { ConsumerAuthView } from '@/shared/consumer/ConsumerAuthView';
export function SplashScreen() {
  useEffect(()=>{const timer=setTimeout(()=>router.replace('/home'),450);return()=>clearTimeout(timer);},[]);
  return <ConsumerAuthView splash apple={false}/>;
}
