import { OTHER_HOLDINGS, getCharacter } from '../data/dex.js';
import { useAppData } from '../state/AppData.jsx';
import useViewStack from '../hooks/useViewStack.js';
import Screen from './Screen.jsx';
import CharacterDetail from './CharacterDetail.jsx';

// 설정 목록 아이콘 (선 아이콘, 24×24)
const ICONS = {
  profile: <><circle cx="9" cy="8" r="3.5" /><path d="M3 19c.6-3.2 3-5 6-5 1.3 0 2.5.3 3.4.9" /><path d="M14.5 19.5l.5-2.5 4.5-4.5 2 2-4.5 4.5z" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /><circle cx="12" cy="15.5" r="1" /></>,
  logout: <><path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10" /><path d="M15 8l4 4-4 4" /><path d="M19 12H9.5" /></>,
  swap: <><path d="M5 8h13l-3.5-3.5" /><path d="M19 16H6l3.5 3.5" /></>,
  friend: <><circle cx="9" cy="8" r="3.5" /><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5" /><path d="M18.5 8.5v5M16 11h5" /></>,
  bell: <><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  book: <><path d="M12 6.5C10.3 5.2 8 4.8 4 5v13c4-.2 6.3.2 8 1.5 1.7-1.3 4-1.7 8-1.5V5c-4-.2-6.3.2-8 1.5z" /><path d="M12 6.5v13" /></>,
  chat: <><path d="M12 4.5c4.7 0 8 3 8 6.8s-3.3 6.7-8 6.7c-1 0-2-.1-2.9-.4L5 19.5l1-3.5C4.7 14.8 4 13.1 4 11.3 4 7.5 7.3 4.5 12 4.5z" /><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" /></>,
  doc: <><path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z" /><path d="M14 3.5V8h4" /><path d="M8.5 12.5h7M8.5 16h5" /></>,
};
const Icon = ({ name }) => <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>;
const ChevronRight = () => <svg className="set-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>;

// 설정 화면 목록. 아직 기능이 없는 항목은 '준비 중' 화면으로
const GROUPS = [
  { title: '계정 설정', items: [
    { id: 'profile', icon: 'profile', label: '프로필 정보 수정' },
    { id: 'password', icon: 'lock', label: '비밀번호 변경' },
    { id: 'logout', icon: 'logout', label: '로그아웃' },
  ] },
  { title: '알림 설정', items: [
    { id: 'tradeNoti', icon: 'swap', label: '교환 요청 알림' },
    { id: 'friendNoti', icon: 'friend', label: '친구 요청 알림' },
    { id: 'appNoti', icon: 'bell', label: '앱 소식 알림' },
  ] },
  { title: '기타', items: [
    { id: 'guide', icon: 'book', label: '앱 이용 가이드' },
    { id: 'contact', icon: 'chat', label: '문의하기' },
    { id: 'terms', icon: 'doc', label: '약관 및 개인정보처리방침' },
  ] },
];
const LABELS = Object.fromEntries(GROUPS.flatMap((g) => g.items.map((it) => [it.id, it.label])));

// 마이 화면 공통 틀: 동그란 뒤로가기 + 가운데 제목
function SetPage({ title, onBack, children }) {
  return (
    <div className="set-page">
      <header className="set-head">
        <button type="button" className="set-back" onClick={onBack} aria-label="뒤로가기">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
        </button>
        <h2>{title}</h2>
      </header>
      {children}
    </div>
  );
}

export default function MyPage({ onGoCalendar, onProposeExchange, onLogout, userName = '', userId = '' }) {
  const { owned, wishlist, history, toggleWish } = useAppData();
  const { view, push, pop } = useViewStack();

  // 마이페이지04: 갖고 싶은 캐릭터
  if (view.name === 'wishlist') {
    return (
      <Screen className="soft-screen" title="갖고 싶은 캐릭터" onBack={pop}>
        <div className="row-list">
          {wishlist.length === 0 && <p className="empty-note">교환 탭에서 ♡를 눌러 관심 캐릭터를 등록해보세요</p>}
          {wishlist.map((id) => {
            const c = getCharacter(id);
            return (
              <button key={id} className="row-card" onClick={() => push({ name: 'wishDetail', id })}>
                <span className="row-emoji">{c.emoji}</span>
                <span className="row-main">{c.name}</span>
              </button>
            );
          })}
        </div>
      </Screen>
    );
  }

  // 마이페이지05: 관심 캐릭터 상세
  if (view.name === 'wishDetail') {
    const c = getCharacter(view.id);
    return (
      <CharacterDetail
        character={c}
        collected={owned.includes(c.id)}
        title="관심 캐릭터"
        onBack={pop}
        actions={
          <div className="action-row">
            <button
              className="title-btn"
              onClick={() => {
                toggleWish(c.id);
                pop();
              }}
            >
              관심 해제
            </button>
            <button className="title-btn" onClick={() => push({ name: 'holders', id: c.id })}>
              교환 찾기
            </button>
          </div>
        }
      />
    );
  }

  // 마이페이지06: 해당 캐릭터 보유자 목록 → 교환 제안(교환03)
  if (view.name === 'holders') {
    const c = getCharacter(view.id);
    const holders = OTHER_HOLDINGS.filter((h) => h.characterId === c.id);
    return (
      <Screen className="soft-screen" title={`${c.name} 보유자`} onBack={pop}>
        <div className="row-list">
          {holders.length === 0 && <p className="empty-note">아직 이 캐릭터를 가진 사용자가 없어요</p>}
          {holders.map((h) => (
            <div key={h.id} className="row-card static">
              <span className="row-emoji">{c.emoji}</span>
              <span className="row-main">{h.owner}님</span>
              <button className="chip" onClick={() => onProposeExchange(h)}>교환 제안</button>
            </div>
          ))}
        </div>
      </Screen>
    );
  }

  // 마이페이지03: 교환 내역
  if (view.name === 'history') {
    return (
      <Screen className="soft-screen" title="교환 내역" onBack={pop}>
        <div className="row-list">
          {history.length === 0 && <p className="empty-note">교환 내역이 없어요</p>}
          {history.map((h) => (
            <div key={h.id} className="row-card static">
              <span className="row-emoji">{getCharacter(h.partnerChar).emoji}</span>
              <span className="row-main">
                {h.partner}님 · {getCharacter(h.partnerChar).name} ⇄ {getCharacter(h.myChar).name}
                <br />
                <small>{h.date}</small>
              </span>
              <span className={`row-sub ${h.kind === '거절' ? 'bad' : ''}`}>{h.kind}</span>
            </div>
          ))}
        </div>
      </Screen>
    );
  }

  // 설정의 아직 준비 중인 항목
  if (view.name === 'soon') {
    return (
      <SetPage title={LABELS[view.id]} onBack={pop}>
        <p className="set-soon">준비 중이에요</p>
      </SetPage>
    );
  }

  // 마이 = 설정 화면 (프로필 + 계정·알림·기타)
  const open = (id) => (id === 'logout' ? onLogout() : push({ name: 'soon', id }));
  return (
    <SetPage title="설정" onBack={onGoCalendar}>
      <button type="button" className="set-card set-profile" onClick={() => open('profile')}>
        <span className="set-avatar" aria-hidden="true" />
        <span className="set-profile-text">
          <strong>{userName || '사용자'}</strong>
          <small>@{userId || 'user'}</small>
        </span>
        <ChevronRight />
      </button>

      {GROUPS.map((g) => (
        <section key={g.title}>
          <h3 className="set-title">{g.title}</h3>
          <div className="set-card set-list">
            {g.items.map((it) => (
              <button key={it.id} type="button" className="set-row" onClick={() => open(it.id)}>
                <span className="set-icon"><Icon name={it.icon} /></span>
                <span className="set-label">{it.label}</span>
                <ChevronRight />
              </button>
            ))}
          </div>
        </section>
      ))}
    </SetPage>
  );
}
