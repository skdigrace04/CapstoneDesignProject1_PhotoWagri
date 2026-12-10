import { useMemo, useState } from 'react';
import { MONTH_THEMES } from '../data/themes.js';
import { inMonth, sortCharacters, toRecord, parseDateKey } from '../data/myCharacters.js';
import { useAppData } from '../state/AppData.jsx';
import useViewStack from '../hooks/useViewStack.js';
import CharacterDetail from './CharacterDetail.jsx';

// 도감 (공책 디자인): 내가 만든 캐릭터를 월별로 폴라로이드에 모아 봄
// 나중에 추가 예정: 관심 캐릭터 모아보기, 정렬(날짜 / 이름 / 희귀도) → data/myCharacters.js 의 sortCharacters 사용

const MONTH_RANGE = 24; // 날짜 선택에 보여줄 최근 개월 수
const MIN_SLOTS = 9; // 빈 폴라로이드를 포함해 최소 3줄은 채운다
const ALL = 'all';

const pad = (n) => String(n).padStart(2, '0');
const monthName = (m) => {
  const name = MONTH_THEMES[m].name;
  return name[0] + name.slice(1).toLowerCase(); // SEPTEMBER → September
};

// 공책 위쪽 스프링
function Rings() {
  return (
    <svg className="dex-rings" viewBox="0 0 204 44" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => {
        const x = 8 + i * 34;
        return (
          <g key={i}>
            <path
              d={`M${x + 4} 34 C${x - 8} 26 ${x - 6} 3 ${x + 10} 4 C${x + 24} 5 ${x + 22} 26 ${x + 13} 34`}
              fill="none" stroke="#6b5444" strokeWidth="3.2" strokeLinecap="round"
            />
            <circle cx={x + 5} cy="35" r="4" fill="#8a7464" />
          </g>
        );
      })}
    </svg>
  );
}

// openId: 처음부터 이 캐릭터의 상세를 열어 둠 (탄생 화면 '도감 보기')
export default function DexPage({ openId = null }) {
  const { characters } = useAppData();
  const { view, push, pop } = useViewStack(
    openId ? [{ name: 'main' }, { name: 'detail', id: openId }] : undefined
  );

  const now = new Date();
  const monthOptions = useMemo(
    () =>
      Array.from({ length: MONTH_RANGE }, (_, k) => {
        const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
        return { value: `${d.getFullYear()}-${d.getMonth()}`, year: d.getFullYear(), month: d.getMonth() };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // 처음 보여줄 달: 캐릭터가 있는 가장 최근 달 (없으면 이번 달)
  const latest = useMemo(() => sortCharacters(characters, 'date').at(-1), [characters]);
  const [picked, setPicked] = useState(null);
  const latestValue = latest
    ? `${parseDateKey(latest.date).getFullYear()}-${parseDateKey(latest.date).getMonth()}`
    : monthOptions[0].value;
  const monthValue = picked ?? (monthOptions.some((o) => o.value === latestValue) ? latestValue : monthOptions[0].value);
  const [kind, setKind] = useState('all'); // all | record | trade (교환은 아직 백엔드 없음)

  const selected = monthOptions.find((o) => o.value === monthValue);
  const daysInMonth = selected ? new Date(selected.year, selected.month + 1, 0).getDate() : null;

  // 이 달(또는 전체 기간)에 만난 차카몬, 날짜순
  const items = useMemo(() => {
    if (kind === 'trade') return [];
    const list = selected ? inMonth(characters, selected.year, selected.month) : characters;
    return sortCharacters(list, 'date');
  }, [characters, selected, kind]);

  if (view.name === 'detail') {
    const character = characters.find((c) => c.id === view.id);
    if (character) {
      return <CharacterDetail character={character} collected record={toRecord(character)} onBack={pop} />;
    }
  }

  const emptyCount = Math.max(MIN_SLOTS, Math.ceil(items.length / 3) * 3) - items.length;

  return (
    <div className="dex-book">
      <div className="dex-page">
        <div className="dex-flag">
          <svg viewBox="0 0 120 34" aria-hidden="true">
            <polygon points="2,3 118,7 104,18 116,31 2,31" fill="#fffaee" stroke="#6b5444" strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
          <h2>도감</h2>
        </div>
        <Rings />

        <div className="dex-filters">
          <label className="dex-select">
            <span className="sr-only">날짜</span>
            <select value={monthValue} onChange={(e) => setPicked(e.target.value)}>
              <option value={ALL}>전체 기간</option>
              {monthOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.year}년 {o.month + 1}월</option>
              ))}
            </select>
          </label>
          <label className="dex-select">
            <span className="sr-only">분류</span>
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">전체</option>
              <option value="record">내 기록</option>
              <option value="trade">교환</option>
            </select>
          </label>
        </div>

        <div className="dex-month-row">
          <h3>{selected ? `${selected.year}, ${monthName(selected.month)}` : 'All'}</h3>
          <span className="dex-count">{selected ? `${items.length}/${daysInMonth}` : `${items.length}마리`}</span>
        </div>

        <div className="dex-list">
          {items.map((c) => {
            const d = parseDateKey(c.date);
            return (
              <button
                key={c.id}
                type="button"
                className="polaroid"
                onClick={() => push({ name: 'detail', id: c.id })}
                aria-label={`${c.name} 상세 보기`}
              >
                <span className="polaroid-photo"><img src={c.image} alt="" loading="lazy" draggable={false} /></span>
                <span className="polaroid-caption">
                  <strong>{c.name}</strong>
                  <small>{pad(d.getMonth() + 1)}.{pad(d.getDate())}</small>
                </span>
              </button>
            );
          })}
          {Array.from({ length: emptyCount }, (_, i) => (
            <div key={`empty-${i}`} className="polaroid is-empty" aria-hidden="true">
              <span className="polaroid-photo" />
              <span className="polaroid-caption" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
