import { useEffect, useState } from 'react';
import { CATALOG, getCharacter } from '../data/dex.js';
import { findCharacterRecord } from '../data/records.js';
import { useAppData } from '../state/AppData.jsx';
import useViewStack from '../hooks/useViewStack.js';
import Screen from './Screen.jsx';
import CharacterDetail from './CharacterDetail.jsx';

export default function DexPage() {
  const { owned, history } = useAppData();
  const { view, push, pop } = useViewStack();
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 1500);
    return () => clearTimeout(timer);
  }, [notice]);

  // 캘린더 상세와 같은 화면을 보여주기 위해 이 캐릭터가 태어난 기록을 찾는다
  const getRecord = (id) => {
    const found = findCharacterRecord(id);
    if (found) return { ...found, photos: [] };
    const trade = history.find((h) => h.kind === '교환 완료' && h.partnerChar === id);
    if (trade) {
      const [y, m, d] = trade.date.split('.').map(Number);
      return { date: new Date(y, m - 1, d), note: `${trade.partner}님과 교환해서 만났어요`, photos: [] };
    }
    return { photos: [] };
  };

  if (view.name === 'detail') {
    return <CharacterDetail character={getCharacter(view.id)} collected record={getRecord(view.id)} onBack={pop} />;
  }

  return (
    <Screen title="도감" right={<span className="screen-count">{owned.length} / {CATALOG.length}</span>}>
      <div className="dex-grid">
        {CATALOG.map((c) => {
          const has = owned.includes(c.id);
          return (
            <button
              key={c.id}
              className={`dex-card ${has ? '' : 'locked'}`}
              // 미획득 카드는 이동하지 않고 안내만 보여준다
              onClick={() => (has ? push({ name: 'detail', id: c.id }) : setNotice('아직 획득하지 못한 캐릭터예요.'))}
            >
              <span className="dex-emoji">{has ? c.emoji : '❔'}</span>
              <span className="dex-name">{has ? c.name : '???'}</span>
            </button>
          );
        })}
      </div>
      <p className="notice">{notice}</p>
    </Screen>
  );
}
