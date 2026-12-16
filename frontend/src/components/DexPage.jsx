import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MONTH_THEMES } from '../data/themes.js';
import mapleImg from '../assets/cal_deco/스티커30.png';
import leafImg from '../assets/cal_deco/스티커32.png';
import { inMonth, sortCharacters, toRecord, parseDateKey } from '../data/myCharacters.js';
import { useAppData } from '../state/AppData.jsx';
import useViewStack from '../hooks/useViewStack.js';
import useSwipe from '../hooks/useSwipe.js';
import CharacterDetail from './CharacterDetail.jsx';

// 도감: 내가 만든 캐릭터를 월별 카드에 모아 봄 (빈 칸은 연하게 채워 둠)
// 나중에 추가 예정: 관심 캐릭터 모아보기, 정렬(날짜 / 이름 / 희귀도) → data/myCharacters.js 의 sortCharacters 사용


const pad = (n) => String(n).padStart(2, '0');
const monthName = (m) => {
  const name = MONTH_THEMES[m].name;
  return name[0] + name.slice(1).toLowerCase(); // SEPTEMBER → September
};

// 카드 테두리: 둥근 사각형 + 위쪽 가운데가 살짝 파인 곡선 (시안 342px 기준 비율)
const CARD_R = 34;
const DIP = 18;
function cardPath(w, h) {
  const r = Math.min(CARD_R, w / 2, h / 2);
  const a = w * 0.29, m = w * 0.5, b = w * 0.72;
  return [
    `M0 ${r}`, `A${r} ${r} 0 0 1 ${r} 0`, `L${a} 0`,
    `C${a + 30} 0 ${m - 35} ${DIP} ${m} ${DIP}`,
    `C${m + 35} ${DIP} ${b - 30} 0 ${b} 0`,
    `L${w - r} 0`, `A${r} ${r} 0 0 1 ${w} ${r}`, `L${w} ${h - r}`,
    `A${r} ${r} 0 0 1 ${w - r} ${h}`, `L${r} ${h}`, `A${r} ${r} 0 0 1 0 ${h - r}`, 'Z',
  ].join(' ');
}

// 카드 크기를 재서 SVG 배경을 그림 (곡선이 늘어나지 않게 px 단위로)
function useSize() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const roRef = useRef(null);
  // 콜백 ref: 상세 화면에서 돌아와 카드가 새로 붙을 때도 다시 잼
  const ref = useCallback((el) => {
    roRef.current?.disconnect();
    roRef.current = null;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el, { box: 'border-box' });
    roRef.current = ro;
  }, []);
  return [ref, size];
}

// 이전/다음 달 화살표 (캘린더와 같은 선 아이콘)
const Chevron = ({ dir }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

const MIN_SLOTS = 9; // 빈 칸 포함 최소 칸 수 (3줄)

// openId: 처음부터 이 캐릭터의 상세를 열어 둠 (탄생 화면 '도감 보기')
export default function DexPage({ openId = null }) {
  const { characters } = useAppData();
  const { view, push, pop } = useViewStack(
    openId ? [{ name: 'main' }, { name: 'detail', id: openId }] : undefined
  );

  const now = new Date();
  const thisMonth = { year: now.getFullYear(), month: now.getMonth() };

  // 처음 보여줄 달: 캐릭터가 있는 가장 최근 달 (없으면 이번 달). 화살표·스와이프로 옮기면 그 달로 고정
  const latest = useMemo(() => sortCharacters(characters, 'date').at(-1), [characters]);
  const [picked, setPicked] = useState(null);
  const latestDate = latest ? parseDateKey(latest.date) : null;
  const selected = picked ?? (latestDate ? { year: latestDate.getFullYear(), month: latestDate.getMonth() } : thisMonth);
  const [kind, setKind] = useState('all'); // all | record | trade (교환은 아직 백엔드 없음)
  const [slide, setSlide] = useState(''); // 달이 바뀐 방향 (next | prev) → 칸들이 그쪽에서 밀려 들어옴

  // 달 이동 (홈·캘린더와 같은 방식: 화살표 / 좌우 스와이프 / '오늘')
  const moveMonth = (delta) => {
    setSlide(delta > 0 ? 'next' : 'prev');
    const d = new Date(selected.year, selected.month + delta, 1);
    setPicked({ year: d.getFullYear(), month: d.getMonth() });
  };
  const isThisMonth = selected.year === thisMonth.year && selected.month === thisMonth.month;
  const goToday = () => {
    setSlide(selected.year * 12 + selected.month < thisMonth.year * 12 + thisMonth.month ? 'next' : 'prev');
    setPicked(thisMonth);
  };
  const cardSwipe = useSwipe({ onLeft: () => moveMonth(1), onRight: () => moveMonth(-1) });

  const [cardRef, card] = useSize();
  // 목록 위/아래에 더 볼 칸이 있으면 그쪽 끝을 흐리게 (스크롤 단서)
  const [edge, setEdge] = useState({ top: false, bottom: false });
  const listRef = useRef(null);
  const updateEdge = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const top = el.scrollTop > 2;
    const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
    setEdge((e) => (e.top === top && e.bottom === bottom ? e : { top, bottom }));
  }, []);
  const daysInMonth = new Date(selected.year, selected.month + 1, 0).getDate();

  // 이 달에 만난 챠카몬, 날짜순
  const items = useMemo(() => {
    if (kind === 'trade') return [];
    return sortCharacters(inMonth(characters, selected.year, selected.month), 'date');
  }, [characters, selected.year, selected.month, kind]);

  // 칸 수나 카드 크기가 바뀌면 흐림 여부 다시 계산
  useEffect(updateEdge, [updateEdge, items.length, card.h]);

  if (view.name === 'detail') {
    const character = characters.find((c) => c.id === view.id);
    if (character) {
      return <CharacterDetail character={character} collected record={toRecord(character)} onBack={pop} />;
    }
  }

  const emptySlots = Math.max(MIN_SLOTS - items.length, (3 - (items.length % 3)) % 3);

  return (
    <div className="dex-book">
      <h2 className="dex-title">도감</h2>

      <div className="dex-filters">
        <label className="dex-select">
          <span className="sr-only">분류</span>
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="all">전체</option>
            <option value="record">내 기록</option>
            <option value="trade">교환</option>
          </select>
          <span className="dex-select-label" aria-hidden="true">분류</span>
        </label>
        {/* 다른 달을 보고 있을 때만: 오늘이 있는 달로 돌아가기 */}
        {!isThisMonth && (
          <button type="button" className="today-btn dex-today" onClick={goToday} aria-label="오늘로 이동">오늘</button>
        )}
      </div>

      <section className="dex-card-box" ref={cardRef} {...cardSwipe}>
        {card.w > 0 && (
          <svg className="dex-card-bg" width={card.w} height={card.h} viewBox={`-1 -1 ${card.w + 2} ${card.h + 2}`} aria-hidden="true">
            <defs>
              <linearGradient id="dex-card-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f4e0c8" />
                <stop offset=".5" stopColor="#faf0e3" />
                <stop offset="1" stopColor="#f7e7d4" />
              </linearGradient>
            </defs>
            <path d={cardPath(card.w, card.h)} fill="url(#dex-card-fill)" stroke="#d9b597" strokeWidth="1.5" />
          </svg>
        )}
        <img className="dex-deco maple" src={mapleImg} alt="" draggable={false} />
        <img className="dex-deco leaf" src={leafImg} alt="" draggable={false} />

        <div className="dex-month-row">
          <div className="dex-month-nav">
            <button type="button" className="month-arrow" onClick={() => moveMonth(-1)} aria-label="이전 달"><Chevron dir="left" /></button>
            <h3>{selected.year}, {monthName(selected.month)}</h3>
            <button type="button" className="month-arrow" onClick={() => moveMonth(1)} aria-label="다음 달"><Chevron dir="right" /></button>
          </div>
          <span className="dex-count">{items.length}/{daysInMonth}</span>
        </div>

        {items.length === 0 && (
          <p className="dex-empty">
            {kind === 'trade' ? '아직 교환으로 만난 챠카몬이 없어요' : '이 달에는 아직 챠카몬이 없어요'}
          </p>
        )}
        <div
          ref={(el) => {
            listRef.current = el;
            if (el) requestAnimationFrame(updateEdge);
          }}
          onScroll={updateEdge}
          className={`dex-list ${slide ? `slide-${slide}` : ''} ${edge.top ? 'fade-top' : ''} ${edge.bottom ? 'fade-bottom' : ''}`}
          key={`${selected.year}-${selected.month}`}
        >
          {items.map((c) => {
            const d = parseDateKey(c.date);
            return (
              <button
                key={c.id}
                type="button"
                className="dex-slot"
                onClick={() => push({ name: 'detail', id: c.id })}
                aria-label={`${c.name} 상세 보기`}
              >
                <span className="dex-slot-photo"><img src={c.image} alt="" loading="lazy" draggable={false} /></span>
                <span className="dex-slot-caption">
                  <strong>{c.name}</strong>
                  <small>{pad(d.getMonth() + 1)}.{pad(d.getDate())}</small>
                </span>
              </button>
            );
          })}
          {Array.from({ length: emptySlots }, (_, i) => (
            <span key={`empty-${i}`} className="dex-slot empty" aria-hidden="true">
              <span className="dex-slot-photo" />
              <span className="dex-slot-caption" />
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
