import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { noteMotionReadiness } from '../hooks/useCharacterMotion.js';
import { INITIAL_HISTORY, INITIAL_OWNED, INITIAL_RECEIVED } from '../data/dex.js';

const AppDataContext = createContext(null);

export const useAppData = () => useContext(AppDataContext);

const todayText = () => {
  const d = new Date();
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
};

// 탭 사이에서 공유하는 더미 상태: 도감, 관심 캐릭터, 교환 요청·내역
export function AppDataProvider({ children }) {
  const [owned, setOwned] = useState(INITIAL_OWNED);
  const [wishlist, setWishlist] = useState([]);
  const [sent, setSent] = useState([]);
  const [received, setReceived] = useState(INITIAL_RECEIVED);
  const [history, setHistory] = useState(INITIAL_HISTORY);

  // 내가 만든 캐릭터 (서버 DB). 도감·캘린더가 함께 사용한다.
  // { id, image, name, nameEn, description, personality, keywords[], rarity, note, date: 'YYYY-MM-DD', photos[] }
  const [characters, setCharacters] = useState([]);
  const [charactersLoaded, setCharactersLoaded] = useState(false);

  const loadCharacters = useCallback(async () => {
    try {
      const response = await fetch('/characters.php', { credentials: 'include' });
      const data = await response.json();
      if (response.ok && data.success) {
        setCharacters((prev) => {
          noteMotionReadiness(prev, data.characters); // 모션이 0개 → 생기면 인사 예약
          return data.characters;
        });
      }
    } catch (error) {
      console.error('캐릭터 목록을 불러오지 못했어요.', error);
    } finally {
      setCharactersLoaded(true);
    }
  }, []);

  // 모션을 만드는 중인 캐릭터가 있으면 8초마다 목록을 다시 받아서, 완성되는 대로 화면에 반영
  const motionsPending = characters.some((c) => Object.values(c.motions ?? {}).some((m) => m.status === 'running'));
  useEffect(() => {
    if (!motionsPending) return undefined;
    const timer = setTimeout(loadCharacters, 8000);
    return () => clearTimeout(timer);
  }, [motionsPending, characters, loadCharacters]);

  const clearCharacters = useCallback(() => {
    setCharacters([]);
    setCharactersLoaded(false);
  }, []);

  const toggleWish = (id) =>
    setWishlist((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  const sendRequest = ({ to, wantId, giveId, message }) =>
    setSent((list) => [{ id: `s${Date.now()}`, status: '수락 대기', to, wantId, giveId, message }, ...list]);

  // 받은 요청 수락/거절: 수락하면 도감에 반영하고 교환 내역에 남긴다
  const answerRequest = (id, accept) => {
    const req = received.find((r) => r.id === id);
    if (!req) return;
    setReceived((list) => list.filter((r) => r.id !== id));
    if (accept) setOwned((list) => (list.includes(req.offerId) ? list : [...list, req.offerId]));
    setHistory((list) => [
      {
        id: `h${Date.now()}`,
        kind: accept ? '교환 완료' : '거절',
        partner: req.from,
        partnerChar: req.offerId,
        myChar: req.wantId,
        date: todayText(),
      },
      ...list,
    ]);
  };

  const value = {
    owned, wishlist, sent, received, history, toggleWish, sendRequest, answerRequest,
    characters, charactersLoaded, loadCharacters, clearCharacters,
  };
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
