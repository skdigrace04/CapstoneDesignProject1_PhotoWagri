import { useState } from 'react';
import { OTHER_HOLDINGS, getCharacter } from '../data/dex.js';
import { useAppData } from '../state/AppData.jsx';
import useViewStack from '../hooks/useViewStack.js';
import Screen from './Screen.jsx';
import CharacterDetail from './CharacterDetail.jsx';
import ExchangeCompose from './ExchangeCompose.jsx';

// initial: 다른 탭에서 특정 화면으로 바로 들어올 때 쓰는 화면 스택
export default function ExchangePage({ initial }) {
  const { owned, wishlist, sent, received, toggleWish, answerRequest } = useAppData();
  const { view, push, pop, reset } = useViewStack(initial ?? undefined);
  const [query, setQuery] = useState('');

  // 교환01: 캐릭터 교환 메인
  if (view.name === 'main') {
    const q = query.trim();
    const holdings = OTHER_HOLDINGS.filter(
      (h) => !q || getCharacter(h.characterId).name.includes(q) || h.owner.includes(q)
    );
    return (
      <Screen title="교환">
        <input
          className="search-input"
          value={query}
          placeholder="캐릭터 이름이나 사용자 검색"
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="chip-row">
          <button className="chip" onClick={() => push({ name: 'received' })}>
            받은 요청 {received.length > 0 && <b>{received.length}</b>}
          </button>
          <button className="chip" onClick={() => push({ name: 'sent' })}>
            보낸 요청 {sent.length > 0 && <b>{sent.length}</b>}
          </button>
        </div>
        <p className="write-label">인기 · 친구들의 챠카몬</p>
        <div className="row-list">
          {holdings.length === 0 && <p className="empty-note">검색 결과가 없어요</p>}
          {holdings.map((h) => {
            const c = getCharacter(h.characterId);
            return (
              <button key={h.id} className="row-card" onClick={() => push({ name: 'other', holding: h })}>
                <span className="row-emoji">{c.emoji}</span>
                <span className="row-main">{c.name}</span>
                <span className="row-sub">{h.owner}님</span>
              </button>
            );
          })}
        </div>
      </Screen>
    );
  }

  // 교환02: 다른 사용자의 캐릭터 상세
  if (view.name === 'other') {
    const { holding } = view;
    const c = getCharacter(holding.characterId);
    const wished = wishlist.includes(c.id);
    return (
      <CharacterDetail
        character={c}
        collected={owned.includes(c.id)}
        meta={`보유자: ${holding.owner}님`}
        onBack={pop}
        actions={
          <div className="action-row">
            <button className="title-btn" onClick={() => toggleWish(c.id)}>
              {wished ? '♥ 관심 해제' : '♡ 관심 등록'}
            </button>
            <button className="title-btn" onClick={() => push({ name: 'compose', holding })}>
              교환 요청하기
            </button>
          </div>
        }
      />
    );
  }

  // 교환03: 교환 요청 작성 → 보낸 요청 목록
  if (view.name === 'compose') {
    return (
      <ExchangeCompose
        holding={view.holding}
        onBack={pop}
        onSent={() => reset({ name: 'main' }, { name: 'sent' })}
      />
    );
  }

  // 받은 요청 목록
  if (view.name === 'received') {
    return (
      <Screen title="받은 요청" onBack={pop}>
        <div className="row-list">
          {received.length === 0 && <p className="empty-note">받은 요청이 없어요</p>}
          {received.map((r) => (
            <button key={r.id} className="row-card" onClick={() => push({ name: 'decision', id: r.id })}>
              <span className="row-emoji">{getCharacter(r.offerId).emoji}</span>
              <span className="row-main">{r.from}님의 요청</span>
              <span className="row-sub">→ {getCharacter(r.wantId).name}</span>
            </button>
          ))}
        </div>
      </Screen>
    );
  }

  // 받은 요청을 수락하는가? (수락 → 교환 완료, 거절 → 내역에 '거절')
  if (view.name === 'decision') {
    const req = received.find((r) => r.id === view.id);
    if (!req) return null;
    const offer = getCharacter(req.offerId);
    const want = getCharacter(req.wantId);
    const answer = (accept) => {
      answerRequest(req.id, accept);
      reset({ name: 'main' }, { name: 'done', accept, offerName: offer.name });
    };
    return (
      <Screen
        title="요청 확인"
        onBack={pop}
        footer={
          <div className="action-row">
            <button className="title-btn" onClick={() => answer(false)}>거절</button>
            <button className="title-btn" onClick={() => answer(true)}>수락</button>
          </div>
        }
      >
        <div className="trade">
          <p>{req.from}님이 교환을 요청했어요</p>
          <div className="trade-box">
            <div><span className="row-emoji">{offer.emoji}</span><br />{offer.name}<br /><small>받게 될 캐릭터</small></div>
            <span className="trade-arrow">⇄</span>
            <div><span className="row-emoji">{want.emoji}</span><br />{want.name}<br /><small>내 캐릭터</small></div>
          </div>
          {req.message && <p className="detail-note">"{req.message}"</p>}
        </div>
      </Screen>
    );
  }

  // 교환 완료 / 거절 처리 결과
  if (view.name === 'done') {
    return (
      <Screen title={view.accept ? '교환 완료' : '거절 완료'} footer={<button className="title-btn" onClick={() => reset({ name: 'main' })}>확인</button>}>
        <div className="trade">
          {view.accept ? (
            <p>교환이 완료됐어요!<br />{view.offerName}이(가) 도감에 추가됐어요.</p>
          ) : (
            <p>요청을 거절했어요.<br />마이 → 교환 내역에서 확인할 수 있어요.</p>
          )}
        </div>
      </Screen>
    );
  }

  // 보낸 요청 목록
  return (
    <Screen title="보낸 요청" onBack={pop}>
      <div className="row-list">
        {sent.length === 0 && <p className="empty-note">보낸 요청이 없어요</p>}
        {sent.map((s) => (
          <div key={s.id} className="row-card static">
            <span className="row-emoji">{getCharacter(s.wantId).emoji}</span>
            <span className="row-main">{s.to}님에게 {getCharacter(s.giveId).name} 제안</span>
            <span className="row-sub">{s.status}</span>
          </div>
        ))}
      </div>
    </Screen>
  );
}
