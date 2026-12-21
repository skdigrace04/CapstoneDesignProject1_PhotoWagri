import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MONTH_THEMES, SEASON_THEMES, getSeason } from '../data/themes.js';
import { inMonth, sortCharacters, toRecord, parseDateKey } from '../data/myCharacters.js';
import { useAppData } from '../state/AppData.jsx';
import useViewStack from '../hooks/useViewStack.js';
import useSwipe from '../hooks/useSwipe.js';
import CharacterDetail from './CharacterDetail.jsx';

// 도감: 내가 만든 캐릭터를 월별 카드에 모아 봄 (있는 캐릭터만, 빈 칸 없음)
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


// 년·월 선택 창: 연도 ‹ › + 1~12월. 캐릭터가 있는 달은 점 표시, 맨 아래 '전체 기간 보기'
// 칸에 다 들어갈 때까지 글자를 줄이는 글씨 (폰마다 폭·글꼴이 달라도 안 잘리게)
function FitText({ text, className, max = 16, min = 10 }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      let size = max;
      el.style.fontSize = size + 'px';
      while (size > min && el.scrollWidth > el.clientWidth + 0.5) {
        size -= 0.5;
        el.style.fontSize = size + 'px';
      }
    };
    fit();
    const box = el.closest('.dex-month-title') || el.parentElement;
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [text, max, min]);
  return <span ref={ref} className={className}>{text}</span>;
}

function MonthPicker({ value, allTime, hasMonth, thisMonth, onPick, onAll, onClose }) {
  const [year, setYear] = useState(value.year);
  return (
    <div className="dex-picker-backdrop" onClick={onClose}>
      <div className="dex-picker" role="dialog" aria-label="년·월 선택" onClick={(e) => e.stopPropagation()}>
        <div className="dex-picker-year">
          <button type="button" className="month-arrow" onClick={() => setYear((y) => y - 1)} aria-label="이전 해"><Chevron dir="left" /></button>
          <strong>{year}년</strong>
          <button type="button" className="month-arrow" onClick={() => setYear((y) => y + 1)} aria-label="다음 해"><Chevron dir="right" /></button>
        </div>
        <div className="dex-picker-months">
          {Array.from({ length: 12 }, (_, m) => {
            const isSel = !allTime && year === value.year && m === value.month;
            const isNow = year === thisMonth.year && m === thisMonth.month;
            return (
              <button
                key={m}
                type="button"
                className={`dex-picker-month ${isSel ? 'on' : ''} ${isNow ? 'now' : ''}`}
                onClick={() => onPick({ year, month: m })}
              >
                {m + 1}월
                {hasMonth(year, m) && <span className="dex-picker-dot" aria-label="챠카몬 있음" />}
              </button>
            );
          })}
        </div>
        <button type="button" className={`dex-picker-all ${allTime ? 'on' : ''}`} onClick={onAll}>전체 기간 보기</button>
      </div>
    </div>
  );
}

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
  const [allTime, setAllTime] = useState(false); // 전체 기간 보기
  const [pickerOpen, setPickerOpen] = useState(false); // 년·월 선택 창
  // 캐릭터가 있는 달 (선택 창의 점 표시)
  const filledMonths = useMemo(() => new Set(characters.map((c) => c.date.slice(0, 7))), [characters]);
  const hasMonth = (y, m) => filledMonths.has(`${y}-${pad(m + 1)}`);
  const [slide, setSlide] = useState(''); // 달이 바뀐 방향 (next | prev) → 칸들이 그쪽에서 밀려 들어옴

  // 달 이동 (홈·캘린더와 같은 방식: 화살표 / 좌우 스와이프 / '오늘')
  const moveMonth = (delta) => {
    if (allTime) return; // 전체 기간에서는 달 이동 없음
    setSlide(delta > 0 ? 'next' : 'prev');
    const d = new Date(selected.year, selected.month + delta, 1);
    setPicked({ year: d.getFullYear(), month: d.getMonth() });
  };
  const isThisMonth = selected.year === thisMonth.year && selected.month === thisMonth.month;
  const goToday = () => {
    setAllTime(false);
    setSlide(selected.year * 12 + selected.month < thisMonth.year * 12 + thisMonth.month ? 'next' : 'prev');
    setPicked(thisMonth);
  };
  // 선택 창에서 달을 고르면 그 달로 바로
  const pickMonth = ({ year, month }) => {
    setSlide(year * 12 + month < selected.year * 12 + selected.month ? 'prev' : 'next');
    setAllTime(false);
    setPicked({ year, month });
    setPickerOpen(false);
  };
  const pickAll = () => {
    setSlide('');
    setAllTime(true);
    setPickerOpen(false);
  };
  // 계절 색: 캘린더와 같은 SEASON_THEMES (전체 기간이면 이번 달의 계절)
  const season = SEASON_THEMES[getSeason(allTime ? thisMonth.month : selected.month)];
  const seasonVars = Object.fromEntries(Object.entries(season.colors).map(([k, v]) => [`--s-${k}`, v]));
  // 카드 오른쪽 위 스티커 2개: 그 계절 캘린더 카드 위쪽 스티커 중 오른쪽 두 개
  // 큰 스티커는 큰 자리(왼쪽), 작은 스티커는 작은 자리(오른쪽)에
  const [decoA, decoB] = season.decos.filter((d) => d.top !== undefined).slice(-2).sort((a, b) => b.w - a.w);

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
    const list = allTime ? characters : inMonth(characters, selected.year, selected.month);
    return sortCharacters(list, 'date');
  }, [characters, selected.year, selected.month, kind, allTime]);

  // 칸 수나 카드 크기가 바뀌면 흐림 여부 다시 계산
  useEffect(updateEdge, [updateEdge, items.length, card.h]);

  if (view.name === 'detail') {
    const character = characters.find((c) => c.id === view.id);
    if (character) {
      return <CharacterDetail character={character} collected record={toRecord(character)} onBack={pop} />;
    }
  }

  return (
    <div className="dex-book" style={seasonVars}>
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
        {(!isThisMonth || allTime) && (
          <button type="button" className="today-btn dex-today" onClick={goToday} aria-label="오늘로 이동">오늘</button>
        )}
      </div>

      <section className="dex-card-box" ref={cardRef} {...cardSwipe}>
        {card.w > 0 && (
          <svg className="dex-card-bg" width={card.w} height={card.h} viewBox={`-1 -1 ${card.w + 2} ${card.h + 2}`} aria-hidden="true">
            <defs>
              <linearGradient id="dex-card-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--s-card1)" />
                <stop offset=".5" stopColor="var(--s-card2)" />
                <stop offset="1" stopColor="var(--s-card1)" />
              </linearGradient>
            </defs>
            <path d={cardPath(card.w, card.h)} fill="url(#dex-card-fill)" stroke="var(--s-cardLine)" strokeWidth="1.5" />
          </svg>
        )}
        {decoA && <img className="dex-deco maple" src={decoA.src} alt="" draggable={false} />}
        {decoB && <img className="dex-deco leaf" src={decoB.src} alt="" draggable={false} />}

        <div className="dex-month-row">
          <div className={`dex-month-nav ${allTime ? 'all' : ''}`}>
            <button type="button" className="month-arrow" onClick={() => moveMonth(-1)} aria-label="이전 달" disabled={allTime}><Chevron dir="left" /></button>
            {/* 달 이름을 누르면 년·월 선택 창 */}
            <button type="button" className="dex-month-title" onClick={() => setPickerOpen(true)} aria-haspopup="dialog">
              {/* 좁은 폰에서도 안 잘리게: 연도는 작게 위, 월은 아래 */}
              <h3>{allTime ? '전체 기간' : <><span className="dex-year">{selected.year}</span><FitText className="dex-mon" text={monthName(selected.month)} /></>}</h3>
              <svg className="dex-month-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            <button type="button" className="month-arrow" onClick={() => moveMonth(1)} aria-label="다음 달" disabled={allTime}><Chevron dir="right" /></button>
          </div>
          <span className="dex-count">{allTime ? `${items.length}마리` : `${items.length}/${daysInMonth}`}</span>
        </div>

        {items.length === 0 && (
          <p className="dex-empty">
            {kind === 'trade' ? '아직 교환으로 만난 챠카몬이 없어요' : allTime ? '아직 만난 챠카몬이 없어요' : '이 달에는 아직 챠카몬이 없어요'}
          </p>
        )}
        <div
          ref={(el) => {
            listRef.current = el;
            if (el) requestAnimationFrame(updateEdge);
          }}
          onScroll={updateEdge}
          className={`dex-list ${slide ? `slide-${slide}` : ''} ${edge.top ? 'fade-top' : ''} ${edge.bottom ? 'fade-bottom' : ''}`}
          key={allTime ? 'all' : `${selected.year}-${selected.month}`}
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
                  {/* 이름이 길면(5글자~) 글자를 조금 더 줄여서 다 보이게 */}
                  <strong className={c.name.length >= 6 ? 'long2' : c.name.length >= 5 ? 'long' : ''}>{c.name}</strong>
                  <small>{pad(d.getMonth() + 1)}.{pad(d.getDate())}</small>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {pickerOpen && (
        <MonthPicker
          value={selected}
          allTime={allTime}
          hasMonth={hasMonth}
          thisMonth={thisMonth}
          onPick={pickMonth}
          onAll={pickAll}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}
