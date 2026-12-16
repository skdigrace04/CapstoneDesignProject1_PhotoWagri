import { useState } from 'react';
import { getCharacter } from '../data/dex.js';
import { useAppData } from '../state/AppData.jsx';
import Screen from './Screen.jsx';

// 교환03: 교환 요청 작성
export default function ExchangeCompose({ holding, onBack, onSent }) {
  const { owned, sendRequest } = useAppData();
  const [giveId, setGiveId] = useState(null);
  const [message, setMessage] = useState('');
  const [warning, setWarning] = useState('');

  const target = getCharacter(holding.characterId);

  const submit = () => {
    if (!giveId) {
      setWarning('내가 줄 캐릭터를 선택해주세요.');
      return;
    }
    sendRequest({ to: holding.owner, wantId: target.id, giveId, message: message.trim() });
    onSent();
  };

  return (
    <Screen
      className="soft-screen"
      title="교환 요청하기"
      onBack={onBack}
      footer={<button className="title-btn" onClick={submit}>요청 보내기</button>}
    >
      <div className="compose">
        <p className="write-label">받고 싶은 캐릭터</p>
        <div className="row-card">
          <span className="row-emoji">{target.emoji}</span>
          <span className="row-main">{target.name}</span>
          <span className="row-sub">{holding.owner}님</span>
        </div>

        <p className="write-label">내가 줄 캐릭터</p>
        <div className="pick-grid">
          {owned.map((id) => {
            const c = getCharacter(id);
            return (
              <button
                key={id}
                className={`dex-card ${giveId === id ? 'selected' : ''}`}
                onClick={() => {
                  setGiveId(id);
                  setWarning('');
                }}
              >
                <span className="dex-emoji">{c.emoji}</span>
                <span className="dex-name">{c.name}</span>
              </button>
            );
          })}
        </div>

        <p className="write-label">메시지 <small>(선택)</small></p>
        <textarea
          className="write-note"
          value={message}
          maxLength={50}
          placeholder="상대에게 전할 한마디"
          onChange={(e) => setMessage(e.target.value)}
        />
        <p className="write-warning" role="alert">{warning}</p>
      </div>
    </Screen>
  );
}
