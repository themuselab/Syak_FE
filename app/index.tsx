import { Redirect } from 'expo-router';

// Native branding is shown by the shell; the web starts loading photos immediately.
export default function Index() {
  return <Redirect href="/home" />;
}
