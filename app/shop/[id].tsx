import { useLocalSearchParams } from 'expo-router';

import { ShopDetailScreen } from '@/screens/shop-detail/ShopDetailScreen';
import { useEffect } from 'react';
import { useDetailAccess } from '@/shared/domain/auth/useDetailAccess';
import { Text, View } from 'react-native';
import { colors } from '@/shared/theme/colors';

export default function ShopDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const access=useDetailAccess();
  const {openDetail}=access;
  useEffect(()=>{void openDetail(`/shop/${encodeURIComponent(id)}`,()=>{});},[id,openDetail]);
  if(!access.user)return <View style={{flex:1,backgroundColor:colors.gray[900],alignItems:'center',justifyContent:'center'}}><Text style={{color:colors.gray[50]}}>로그인 상태를 확인하고 있어요</Text></View>;
  return <ShopDetailScreen shopId={id} />;
}
