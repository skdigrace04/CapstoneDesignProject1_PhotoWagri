import { createContext, useContext, useState } from 'react';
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

  const value = { owned, wishlist, sent, received, history, toggleWish, sendRequest, answerRequest };
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
