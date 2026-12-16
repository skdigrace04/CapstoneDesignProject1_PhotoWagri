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

  // 친구 메인: 검색 + 받은/보낸 요청 + 친구 목록 + 친구들의 챠카몬
  if (view.name === 'main') {
    const q = query.trim();
    const holdings = OTHER_HOLDINGS.filter(
      (h) => !q || getCharacter(h.characterId).name.includes(q) || h.owner.includes(q)
    );
    const friends = [...new Set(OTHER_HOLDINGS.map((h) => h.owner))];
    return (
      <div className="fr-page">
        <h2 className="fr-title">친구</h2>

        <label className="fr-search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>
          <span className="sr-only">검색</span>
          <input
            value={query}
            placeholder="캐릭터 이름이나 친구 검색"
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" className="fr-clear" onClick={() => setQuery('')} aria-label="검색어 지우기">×</button>
          )}
        </label>

        <div className="fr-requests">
          <button type="button" className="fr-req" onClick={() => push({ name: 'received' })}>
            <span className="fr-req-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5" /><path d="M12 4v10M8 10l4 4 4-4" /></svg></span>
            <span className="fr-req-label">받은 요청</span>
            <span className={`fr-badge ${received.length ? 'on' : ''}`}>{received.length}</span>
          </button>
          <button type="button" className="fr-req" onClick={() => push({ name: 'sent' })}>
            <span className="fr-req-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5" /><path d="M12 14V4M8 8l4-4 4 4" /></svg></span>
            <span className="fr-req-label">보낸 요청</span>
            <span className={`fr-badge ${sent.length ? 'on' : ''}`}>{sent.length}</span>
          </button>
        </div>

        <h3 className="fr-section">내 친구 <small>{friends.length}</small></h3>
        <div className="fr-friends">
          {friends.map((name, i) => (
            <button
              key={name}
              type="button"
              className={`fr-friend ${q === name ? 'on' : ''}`}
              onClick={() => setQuery(q === name ? '' : name)}
              aria-pressed={q === name}
            >
              <span className={`fr-avatar c${i % 4}`}>{name[0]}</span>
              <span className="fr-friend-name">{name}</span>
            </button>
          ))}
        </div>

        <h3 className="fr-section">{q ? `'${q}' 검색 결과` : '친구들의 챠카몬'}</h3>
        <div className="fr-card">
          {holdings.length === 0 && <p className="fr-empty">검색 결과가 없어요</p>}
          {holdings.map((h) => {
            const c = getCharacter(h.characterId);
            return (
              <button key={h.id} type="button" className="fr-row" onClick={() => push({ name: 'other', holding: h })}>
                <span className="fr-char">{c.emoji}</span>
                <span className="fr-row-text">
                  <strong>{c.name}</strong>
                  <small>{h.owner}님의 챠카몬</small>
                </span>
                {wishlist.includes(c.id) && <span className="fr-heart" aria-label="관심 캐릭터">♥</span>}
                <svg className="set-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
              </button>
            );
          })}
        </div>
      </div>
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
      <Screen className="soft-screen" title="받은 요청" onBack={pop}>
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
        className="soft-screen"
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
      <Screen className="soft-screen" title={view.accept ? '교환 완료' : '거절 완료'} footer={<button className="title-btn" onClick={() => reset({ name: 'main' })}>확인</button>}>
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
    <Screen className="soft-screen" title="보낸 요청" onBack={pop}>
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
