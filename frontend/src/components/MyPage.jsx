import { CATALOG, OTHER_HOLDINGS, getCharacter } from '../data/dex.js';
import { useAppData } from '../state/AppData.jsx';
import useViewStack from '../hooks/useViewStack.js';
import Screen from './Screen.jsx';
import CharacterDetail from './CharacterDetail.jsx';

export default function MyPage({ onGoCalendar, onProposeExchange, onLogout }) {
  const { owned, wishlist, history, toggleWish } = useAppData();
  const { view, push, pop } = useViewStack();

  // 마이페이지04: 갖고 싶은 캐릭터
  if (view.name === 'wishlist') {
    return (
      <Screen title="갖고 싶은 캐릭터" onBack={pop}>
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
      <Screen title={`${c.name} 보유자`} onBack={pop}>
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
      <Screen title="교환 내역" onBack={pop}>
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

  // 마이페이지07: 설정
  if (view.name === 'settings') {
    return (
      <Screen title="설정" onBack={pop}>
        <div className="row-list">
          <button className="row-card" onClick={onLogout}>
            <span className="row-main">로그아웃</span>
          </button>
        </div>
      </Screen>
    );
  }

  // 마이페이지01: 마이
  return (
    <Screen title="마이">
      <div className="profile">
        <span className="profile-emoji">🙂</span>
        <div>
          <strong>나</strong>
          <p>도감 {owned.length} / {CATALOG.length} · 관심 {wishlist.length}</p>
        </div>
      </div>
      <div className="row-list">
        <button className="row-card" onClick={onGoCalendar}><span className="row-main">나의 기록 (캘린더)</span></button>
        <button className="row-card" onClick={() => push({ name: 'wishlist' })}><span className="row-main">갖고 싶은 캐릭터</span></button>
        <button className="row-card" onClick={() => push({ name: 'history' })}><span className="row-main">교환 내역</span></button>
        <button className="row-card" onClick={() => push({ name: 'settings' })}><span className="row-main">설정</span></button>
      </div>
    </Screen>
  );
}
