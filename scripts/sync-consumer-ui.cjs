// App is the authoring source; web commits the generated mirror for standalone Vercel builds.
const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'..');const target=path.resolve(root,'../web');
for(const name of ['ConsumerAuthView.tsx','authNavigation.ts','consumer.css','tokens.css']) {
 const dest=path.join(target,'src/shared/consumer',name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,'src/shared/consumer',name),dest);
}
for(const [from,to] of [['images/syak-symbol-glass.png','auth-symbol.png'],['images/logo-syak-white.png','auth-wordmark.png'],['icons/social-apple.png','social-apple.png'],['icons/social-kakao.png','social-kakao.png'],['icons/social-naver.png','social-naver.png']]) {
 for(const base of [root,target]) {const dest=path.join(base,'public/v2',to);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,'assets',from),dest);}
}
