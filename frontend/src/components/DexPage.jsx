import { useMemo } from 'react';
import { useAppData } from '../state/AppData.jsx';
import { sortCharacters, toRecord } from '../data/myCharacters.js';
import useViewStack from '../hooks/useViewStack.js';
import Screen from './Screen.jsx';
import CharacterDetail from './CharacterDetail.jsx';

// 도감: 내가 만든 캐릭터만 보여준다 (미획득 ??? 없음)
// 나중에 추가 예정: 모아보기(전체 / 월별 / 관심 캐릭터), 정렬(날짜 / 이름 / 희귀도) → data/myCharacters.js 의 inMonth, sortCharacters 사용
// openId: 처음부터 이 캐릭터의 상세를 열어 둠 (탄생 화면 '도감 보기')
export default function DexPage({ openId = null }) {
  const { characters, charactersLoaded } = useAppData();
  const { view, push, pop } = useViewStack(
    openId ? [{ name: 'main' }, { name: 'detail', id: openId }] : undefined
  );
  const sort = 'date';

  const list = useMemo(() => sortCharacters(characters, sort), [characters, sort]);

  if (view.name === 'detail') {
    const character = characters.find((c) => c.id === view.id);
    if (character) {
      return <CharacterDetail character={character} collected record={toRecord(character)} onBack={pop} />;
    }
  }

  return (
    <Screen title="도감" right={<span className="screen-count">{list.length}마리</span>}>
      {charactersLoaded && list.length === 0 && (
        <p className="dex-empty">아직 만난 캐릭터가 없어요.<br />오늘의 사진으로 첫 캐릭터를 만들어 보세요!</p>
      )}
      <div className="dex-grid">
        {list.map((c) => (
          <button key={c.id} className="dex-card" onClick={() => push({ name: 'detail', id: c.id })}>
            <img className="dex-img" src={c.image} alt="" loading="lazy" />
            <span className="dex-name">{c.name}</span>
          </button>
        ))}
      </div>
    </Screen>
  );
}
