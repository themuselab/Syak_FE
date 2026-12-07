import { HomeScreen } from '@/screens/home/HomeScreen';
import { PortfolioScreen } from '@/screens/portfolio/PortfolioScreen';
import { useLocalSearchParams } from 'expo-router';

export default function Home() {
  const {view,v2}=useLocalSearchParams<{view?:string;v2?:string}>();
  if(view!=='map'&&(v2==='1'||process.env.EXPO_PUBLIC_CONSUMER_V2!=='false'))return <PortfolioScreen/>;
  return <HomeScreen />;
}
