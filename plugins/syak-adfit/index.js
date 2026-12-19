const { withPodfile } = require('@expo/config-plugins');
module.exports = config => withPodfile(config, mod => {
  const file = mod.modResults;
  if (file.contents.includes("pod 'SyakAdFit'")) return mod;
  if (!file.contents.includes('use_expo_modules!')) throw new Error('Expo iOS target missing');
  file.contents = file.contents.replace('use_expo_modules!', `use_expo_modules!
  pod 'AdFitSDK', :podspec => '../plugins/syak-adfit/AdFitSDK.podspec'
  pod 'SyakAdFit', :path => '../plugins/syak-adfit'`);
  return mod;
});
