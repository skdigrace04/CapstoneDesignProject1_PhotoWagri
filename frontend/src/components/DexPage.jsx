import { useMemo, useState } from 'react';
import { getCharacter } from '../data/dex.js';
import { getMonthRecords } from '../data/records.js';
import { MONTH_THEMES } from '../data/themes.js';
import { useAppData } from '../state/AppData.jsx';
import useViewStack from '../hooks/useViewStack.js';
import CharacterDetail from './CharacterDetail.jsx';

const MONTH_RANGE = 24; // 날짜 선택에 보여줄 최근 개월 수
const MIN_SLOTS = 9; // 빈 폴라로이드를 포함해 최소 3줄은 채운다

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

export default function DexPage() {
  const { history } = useAppData();
  const { view, push, pop } = useViewStack();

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
  const [monthValue, setMonthValue] = useState(monthOptions[0].value);
  const [kind, setKind] = useState('all'); // all | record | trade
  const { year, month } = monthOptions.find((o) => o.value === monthValue);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // 이 달에 만난 차카몬: 내 기록에서 태어난 것 + 교환으로 받은 것, 날짜순
  const items = useMemo(() => {
    const fromRecords = Object.entries(getMonthRecords(year, month)).map(([key, rec]) => ({
      key,
      kind: 'record',
      character: rec.character,
      date: new Date(year, month, Number(key.slice(8))),
      note: rec.note,
    }));
    const fromTrades = history
      .filter((h) => h.kind === '교환 완료')
      .map((h) => {
        const [y, m, d] = h.date.split('.').map(Number);
        return { h, date: new Date(y, m - 1, d) };
      })
      .filter(({ date }) => date.getFullYear() === year && date.getMonth() === month)
      .map(({ h, date }) => ({
        key: h.id,
        kind: 'trade',
        character: getCharacter(h.partnerChar),
        date,
        note: `${h.partner}님과 교환해서 만났어요`,
      }));
    return [...fromRecords, ...fromTrades]
      .filter((it) => kind === 'all' || it.kind === kind)
      .sort((a, b) => a.date - b.date);
  }, [year, month, kind, history]);

  if (view.name === 'detail') {
    const { character, date, note } = view.item;
    return <CharacterDetail character={character} collected record={{ date, note, photos: [] }} onBack={pop} />;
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
            <select value={monthValue} onChange={(e) => setMonthValue(e.target.value)}>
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
          <h3>{year}, {monthName(month)}</h3>
          <span className="dex-count">{items.length}/{daysInMonth}</span>
        </div>

        <div className="dex-list">
          {items.map((it) => (
            <button
              key={it.key}
              type="button"
              className="polaroid"
              onClick={() => push({ name: 'detail', item: it })}
              aria-label={`${it.character.name} 상세 보기`}
            >
              <span className="polaroid-photo">{it.character.emoji}</span>
              <span className="polaroid-caption">
                <strong>{it.character.name}</strong>
                <small>{pad(it.date.getMonth() + 1)}.{pad(it.date.getDate())}</small>
              </span>
            </button>
          ))}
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
