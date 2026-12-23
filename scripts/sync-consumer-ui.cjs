// App is the authoring source; web commits the generated mirror for standalone Vercel builds.
const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'..');const target=path.resolve(root,'../web');
const {consumer}=require('../src/shared/theme/tokens.js');
fs.writeFileSync(path.join(root,'src/shared/consumer/tokens.css'),'/* Generated from shared/theme/tokens.js by scripts/sync-consumer-ui.cjs. */\n:root {\n'+Object.entries(consumer).map(([key,value])=>`  --syak-${key}: ${value};`).join('\n')+'\n}\n');
for(const name of ['GlassNav.tsx','glass.css','ConsumerAuthView.tsx','authNavigation.ts','imagePolicy.ts','ProgressivePhoto.tsx','consumer.css','tokens.css']) {
 const dest=path.join(target,'src/shared/consumer',name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,'src/shared/consumer',name),dest);
}
for(const [from,to] of [['images/syak-symbol-glass.png','auth-symbol.png'],['images/logo-syak-white.png','auth-wordmark.png'],['icons/social-apple.png','social-apple.png'],['icons/social-kakao.png','social-kakao.png'],['icons/social-naver.png','social-naver.png']]) {
 for(const base of [root,target]) {const dest=path.join(base,'public/v2',to);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,'assets',from),dest);}
}
// Exact Figma exports used by both consumer clients.
for(const name of ['flame.svg','search-solid.svg']) {
 fs.copyFileSync(path.join(root,'public/v2',name),path.join(target,'public/v2',name));
}
