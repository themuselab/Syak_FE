import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

import { GA_MEASUREMENT_ID } from '@/shared/lib/gaConfig';

// 웹 정적 export(app.json web.output)의 HTML 뼈대. 웹 빌드에서만 쓰이고 네이티브 번들엔
// 들어가지 않는다(네이티브 앱은 index.native.tsx → 웹뷰 셸).
// expo-router 기본 Html(expo-router 패키지 build 폴더의 html.js)과 똑같이 두고 GA4 gtag 로더만 더했다
// — 화면 모양은 그대로. 화면 조회는 analytics.ts가 app_screen_view로 직접 보내므로 자동 page_view는 끈다.
const gtagBootstrap = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}',{send_page_view:false});`;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ko">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>샥 · 마음에 드는 뷰티 디자인 찾기</title>
        <meta name="description" content="네일·헤어·뷰티 디자인을 사진으로 둘러보고 샵의 가격과 예약 정보를 확인하세요." />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="샥" />
        <meta property="og:locale" content="ko_KR" />
        <meta property="og:title" content="샥 · 마음에 드는 뷰티 디자인 찾기" />
        <meta property="og:description" content="네일·헤어·뷰티 디자인을 사진으로 둘러보고 샵의 가격과 예약 정보를 확인하세요." />
        <meta property="og:image" content="https://app.themuselab.kr/og-syak-v2.png" />
        <meta property="og:image:secure_url" content="https://app.themuselab.kr/og-syak-v2.png" />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="샥 · 내 주변 뷰티 할인 · 빈자리 정보" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="샥 · 마음에 드는 뷰티 디자인 찾기" />
        <meta name="twitter:description" content="네일·헤어·뷰티 디자인을 사진으로 둘러보고 샵의 가격과 예약 정보를 확인하세요." />
        <meta name="twitter:image" content="https://app.themuselab.kr/og-syak-v2.png" />
        <ScrollViewStyleReset />
        <link rel="preconnect" href="https://images.themuselab.kr" />
        <script dangerouslySetInnerHTML={{__html: `(function(){
  try {
    if(!['www.themuselab.kr','app.themuselab.kr','themuselab.kr'].includes(location.hostname) ||
       !['/','/v2','/v2/','/home'].includes(location.pathname))return;
    const params=new URLSearchParams(location.search);
    if(['code','shop','photo','view','state','token'].some(k=>params.has(k)))return;
    const web=location.hostname!=='app.themuselab.kr';
    const region=(web?params.get('gu'):null)??localStorage.getItem('syak.portfolio.region.v1')??'';
    const category=web?params.get('cat')||'':'';
    const interests=JSON.parse(localStorage.getItem('syak.portfolio.interests')||'[]')
      .filter(v=>['네일','헤어','반영구'].includes(v)).slice(0,3).join(',');
    const q=new URLSearchParams({category,region,search:'',sort:'recommend',interests,limit:'24'});
    const anchor=localStorage.getItem('syak.portfolio.anchor');
    if(!region&&anchor)q.set('anchorShop',anchor);
    const url='https://api.themuselab.kr/api/v1/portfolios?'+q;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),8000);
    const page=fetch(url,{credentials:'include',signal:controller.signal,priority:'high'})
      .then(r=>r.ok?r.json():null).then(data=>{
        if(!data||!Array.isArray(data.items))return null;
        const count=navigator.connection?.saveData?2:innerWidth<700?6:10;
        for(const card of data.items.slice(0,count)){
          if(!card.thumbnailUrl?.startsWith('https://images.themuselab.kr/'))continue;
          const image=new Image();
          image.fetchPriority='high';
          image.src=card.thumbnailUrl;
        }
        return data;
      }).catch(()=>null).finally(()=>clearTimeout(timer));
    window.__syakFeed={url,page};
    setTimeout(()=>{delete window.__syakFeed},10000);
  }catch{}
})();`}} />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
        <link rel="preconnect" href="https://api.themuselab.kr" crossOrigin="use-credentials" />
        <style dangerouslySetInnerHTML={{ __html: "html,body,#root{background:#212529;color:#f8f9fa}" }} />
        {/* GA4 (gtag) — docs/analytics.md */}
        <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} />
        <script dangerouslySetInnerHTML={{ __html: gtagBootstrap }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
