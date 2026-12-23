import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDetailAccess } from '@/shared/domain/auth/useDetailAccess';
import { useAppNews, useMarkNotificationRead, useNotifications } from '@/shared/domain/notification/notification.queries';
import { useDeleteSlotAlerts, useSlotAlerts } from '@/shared/domain/notification/slotAlert.queries';
import { getReadAppNewsIds, markAppNewsRead } from '@/shared/domain/notification/appNewsLocal';
import { markShopSource, track } from '@/shared/lib/analytics';
import { openExternal } from '@/shared/lib/openExternal';
import { Chevron } from '../portfolio/Chevron';
import { V2Icon } from '../portfolio/PortfolioPrimitives.web';
import './notifications.css';

export function NotificationScreen() {
  const { user, openDetail } = useDetailAccess();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{tab?: string}>();
  const [tab, setTab] = useState<'received'|'requests'>('received');
  const [reads, setReads] = useState(new Set<string>());
  const [confirmId, setConfirmId] = useState<string|null>(null);
  const notices = useNotifications(Boolean(user));
  const news = useAppNews();
  const alerts = useSlotAlerts(Boolean(user));
  const markRead = useMarkNotificationRead();
  const remove = useDeleteSlotAlerts();
  useEffect(() => { if (user && params.tab === 'requests') setTab('requests'); }, [user, params.tab]);
  useEffect(() => { void getReadAppNewsIds().then(setReads); }, []);
  useEffect(() => { track('notification_tab_view', {section: tab}); }, [tab]);
  const feed = useMemo(() => [
    ...(news.data ?? []).map(n => ({kind:'news' as const, time:n.publishedAt, item:n})),
    ...(user ? notices.data ?? [] : []).map(n => ({kind:'shop' as const, time:n.createdAt, item:n})),
  ].sort((a,b) => b.time.localeCompare(a.time)), [news.data, notices.data, user]);
  const loading = tab === 'received' ? news.isPending || Boolean(user && notices.isPending) : alerts.isPending;
  const error = tab === 'received' ? news.isError || Boolean(user && notices.isError) : alerts.isError;
  const retry = () => { if(tab === 'received') { void news.refetch(); if(user) void notices.refetch(); } else void alerts.refetch(); };
  const login = () => openDetail('/notifications?tab=requests', () => setTab('requests'));
  const active = (alerts.data ?? []).filter(a => a.status === 'active').length;
  return <main className="syak-notifications" style={{paddingTop:insets.top, paddingBottom:insets.bottom}}>
    <header><button aria-label="뒤로 가기" onClick={() => router.canGoBack() ? router.back() : router.replace('/home')}><Chevron back /></button><h1>알림함</h1><V2Icon name="bell" /></header>
    <nav aria-label="알림 종류">
      <button aria-pressed={tab === 'received'} onClick={() => setTab('received')}>받은 알림</button>
      <button aria-pressed={tab === 'requests'} onClick={() => void login()}>신청 현황 {user ? active : ''}</button>
    </nav>
    <section className="notification-scroll" aria-live="polite">
      {loading ? <div className="notification-empty" role="status">알림을 불러오고 있어요</div> : <>
        {error && <div className="notification-error">일부 알림을 불러오지 못했어요 <button onClick={retry}>다시 시도</button></div>}
        {tab === 'received' ? <>
          {!feed.length && !error && <div className="notification-empty"><V2Icon name="bell" /><h2>{user ? '아직 받은 알림이 없어요' : '관심 있는 샵의 소식을 받아보세요'}</h2><p>{user ? '신청한 빈자리와 샵 소식을 여기서 확인할 수 있어요.' : '로그인하면 즐겨찾는 샵의 빈자리 알림을 확인할 수 있어요.'}</p></div>}
          {feed.map(entry => {
            if(entry.kind === 'shop') {const n=entry.item; return <button key={`shop-${n.id}`} className="notification-card" data-unread={!n.readAt} onClick={() => { if(!n.readAt) markRead(n.id);markShopSource(n.shopId,'notification');router.push(`/shop/${n.shopId}`); }}>
              <span className="notification-category">빈자리 알림 {!n.readAt && '· 새 알림'}</span><strong>{n.shopName}</strong><p>{n.slotDate} · {n.slotTime} 빈자리를 확인해 보세요</p><time>{new Date(n.createdAt).toLocaleString('ko-KR')}</time>
            </button>; }
            const n=entry.item;return <button key={`news-${n.id}`} className="notification-card" data-unread={!reads.has(n.id)} onClick={() => {setReads(prev=>new Set(prev).add(n.id));void markAppNewsRead(n.id);if(n.link)void openExternal(n.link);}}>
              <span className="notification-category">샥 소식 {!reads.has(n.id) && '· 새 알림'}</span><strong>{n.title}</strong><p>{n.body}</p>{n.imageUrl && <img src={n.imageUrl} alt="" loading="lazy" />}<time>{new Date(n.publishedAt).toLocaleDateString('ko-KR')}</time>
            </button>;
          })}
        </> : <>
          {!alerts.data?.length && !error && <div className="notification-empty"><V2Icon name="bell" /><h2>신청한 빈자리 알림이 없어요</h2><p>원하는 샵에서 빈자리 알림을 신청해 보세요.</p><button onClick={()=>router.replace('/home')}>디자인 둘러보기</button></div>}
          {alerts.data?.map(a=><article key={a.id} className="notification-card"><span className="notification-category">{a.status==='active'?'알림 대기 중':a.endedReason==='notified'?'알림 발송 완료':'신청 종료'}</span><strong>{a.shopName}</strong><p>{a.date} · {a.time}</p><button onClick={()=>{remove.reset();setConfirmId(a.id);}}>신청 삭제</button></article>)}
        </>}
      </>}
    </section>
    {!user && <footer><button onClick={()=>void login()}>로그인하고 알림 받기</button></footer>}
    {confirmId && <div className="notification-overlay"><section role="dialog" aria-modal="true" aria-labelledby="notification-delete-title"><h2 id="notification-delete-title">이 알림 신청을 삭제할까요?</h2><p>삭제하면 해당 시간의 빈자리 알림을 받을 수 없어요.</p>{remove.isError && <p role="alert">삭제하지 못했어요. 다시 시도해 주세요.</p>}<button disabled={remove.isPending} onClick={()=>setConfirmId(null)}>취소</button><button disabled={remove.isPending} onClick={()=>remove.mutate([confirmId],{onSuccess:()=>setConfirmId(null)})}>{remove.isPending?'삭제 중…':'삭제'}</button></section></div>}
  </main>;
}
