import { useEffect, useMemo, useState } from 'react';
import { getTheme, getSeason, SEASON_THEMES } from '../data/themes.js';
import { dateKey } from '../data/records.js';
import { byDate, inMonth } from '../data/myCharacters.js';
import { useAppData } from '../state/AppData.jsx';
import useCharacterMotion from '../hooks/useCharacterMotion.js';
import useSwipe from '../hooks/useSwipe.js';
import RoomScene from './RoomScene.jsx';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// 계절 카드: 윗변이 살짝 물결치는 둥근 카드 (시안 390px 기준 단위, 높이는 주 수에 따라 달라짐)
const CARD_W = 370;
const cardPath = (h) =>
  `M0 26 Q0 2 24 2 C80 2 120 16 178 16 C236 16 272 3 318 3 L346 3 Q370 3 370 27 L370 ${h - 24} Q370 ${h} 346 ${h} L24 ${h} Q0 ${h} 0 ${h - 24} Z`;

// 이전/다음 달 화살표 (글자 대신 선 아이콘 → 원 가운데에 정확히)
const Chevron = ({ dir }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

// 날짜 칸(캐릭터의 방) 안의 캐릭터
// - 평소: 숨쉬기/살랑살랑, 모션(GIF)이 있으면 몇 초마다 무작위 모션 (규칙: hooks/useCharacterMotion.js)
// - playing(터치): 통통 튀기
function MovingChar({ character, playing = false, onPlayEnd }) {
  const motion = useCharacterMotion(character, 'calendar', playing);
  // 터치하면 진행 중이던 특수 모션을 멈추고, 통통은 항상 기본 자세로
  useEffect(() => {
    if (playing) motion.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);
  return (
    <img
      className={`room-char ${playing ? 'tap' : motion.idleClass}`}
      style={playing ? undefined : motion.idleStyle}
      src={playing ? motion.restSrc : motion.src}
      alt={character.name}
      draggable={false}
      onAnimationIteration={motion.onAnimationIteration}
      // 기본 모션은 무한 반복이라 끝나지 않음 → 터치 모션이 끝났을 때만 기본 모션으로 복귀
      onAnimationEnd={(e) => e.animationName === 'room-hop' && onPlayEnd?.()}
    />
  );
}

export default function CalendarPage({ onWrite, userName = '' }) {
  const now = new Date();
  const { characters } = useAppData();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [view, setView] = useState('gather'); // gather(모아보기, 기본) | calendar(아래에서 올라오는 달력 팝업)
  const [tapped, setTapped] = useState(null); // 방금 터치한 캐릭터 id (터치 모션 재생 중)
  const [slide, setSlide] = useState(''); // 달이 바뀐 방향 (next | prev) → 날짜 칸이 그쪽에서 밀려 들어옴

  const theme = getTheme(month);
  const season = SEASON_THEMES[getSeason(month)];
  // 이 달의 내 캐릭터 (날짜순) / 날짜 → 캐릭터. 날짜 칸 = 그 캐릭터의 방
  const monthChars = useMemo(
    () => inMonth(characters, year, month).sort((a, b) => (a.date < b.date ? -1 : 1)),
    [characters, year, month],
  );
  const records = useMemo(() => byDate(monthChars), [monthChars]);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const collected = monthChars.length;

  const isToday = (d) => year === now.getFullYear() && month === now.getMonth() && d === now.getDate();

  const isThisMonth = year === now.getFullYear() && month === now.getMonth();
  const goToday = () => {
    setSlide(year * 12 + month < now.getFullYear() * 12 + now.getMonth() ? 'next' : 'prev');
    setYear(now.getFullYear());
    setMonth(now.getMonth());
  };

  const moveMonth = (delta) => {
    setSlide(delta > 0 ? 'next' : 'prev');
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  // 스와이프: 좌우 = 달 이동 (왼쪽으로 밀면 다음 달), 위아래 = 달력 열기/닫기, 토글을 좌우로 밀어도 전환
  const roomSwipe = useSwipe({ onLeft: () => moveMonth(1), onRight: () => moveMonth(-1), onUp: () => setView('calendar') });
  const cardSwipe = useSwipe({ onLeft: () => moveMonth(1), onRight: () => moveMonth(-1), onDown: () => setView('gather') });
  const backdropSwipe = useSwipe({ onDown: () => setView('gather') });
  const toggleSwipe = useSwipe({ onLeft: () => setView('calendar'), onRight: () => setView('gather') });

  // 캐릭터가 있는 날짜: 터치 모션만 (상세페이지는 도감에서) / 빈 날짜: 기록하기
  const selectDay = (d) => {
    const rec = records[dateKey(year, month, d)];
    if (rec) setTapped(rec.id);
    else onWrite(new Date(year, month, d));
  };

  // 항상 6주(42칸) → 달마다 카드 크기·화살표 위치가 같음. 이번 달이 아닌 칸은 앞뒤 달 날짜를 흐리게
  const prevDays = new Date(year, month, 0).getDate();
  const cells = []; // 이번 달 = 날짜 숫자, 앞뒤 달 = { other: 날짜 }
  for (let i = firstDay - 1; i >= 0; i--) cells.push({ other: prevDays - i });
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  for (let d = 1; cells.length < 42; d++) cells.push({ other: d });

  const cardH = 160 + 6 * 62; // 머리(연도·달·요일) 148 + 날짜 6줄(62씩) + 아래 여백 12

  const themeVars = {
    ...Object.fromEntries(Object.entries(season.colors).map(([k, v]) => [`--s-${k}`, v])),
    '--bg': theme.bg,
    '--paper': theme.paper,
    '--line': theme.line,
    '--title': theme.title,
    '--faint': theme.faint,
    '--today': theme.today,
  };

  // 하단 바: 캘린더/모아보기 토글 + 이 달의 챠카몬 진행도 (두 화면 공통)
  const viewBar = (
    <div className="view-bar">
      {/* 선택된 쪽으로 knob이 이동 */}
      <div className={`view-toggle is-${view}`} role="tablist" aria-label="보기 방식" {...toggleSwipe}>
        <span className="view-toggle-knob" aria-hidden="true" />
        <button
          type="button"
          role="tab"
          aria-selected={view === 'calendar'}
          className={view === 'calendar' ? 'active' : ''}
          onClick={() => setView('calendar')}
        >
          캘린더
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'gather'}
          className={view === 'gather' ? 'active' : ''}
          onClick={() => setView('gather')}
        >
          모아보기
        </button>
      </div>
      <div className="progress-box">
        <span>이 달의 챠카몬</span>
        <span className="count">{collected} / {daysInMonth}</span>
        <div className="bar"><div style={{ width: `${(collected / daysInMonth) * 100}%` }} /></div>
      </div>
    </div>
  );

  const open = view === 'calendar';

  // 기본 화면 = 모아보기(월별 방 그림 안에 이 달의 챠카몬, 터치하면 통통)
  // '캘린더'를 누르면 달력 카드가 아래에서 팝업으로 올라오고, 배경을 누르거나 '모아보기'를 누르면 내려감
  return (
    <div className={`calendar-page is-gather ${open ? 'cal-open' : ''}`} style={themeVars}>
      <div className="gather-room" {...roomSwipe}>
        <RoomScene month={month} decos={theme.top} characters={monthChars} />
        <div className="room-head">
          <p className="month-year">{year}</p>
          <div className="month-head">
            <button type="button" className="month-arrow" onClick={() => moveMonth(-1)} aria-label="이전 달"><Chevron dir="left" /></button>
            <h1 className="room-title">{theme.name}</h1>
            <button type="button" className="month-arrow" onClick={() => moveMonth(1)} aria-label="다음 달"><Chevron dir="right" /></button>
          </div>
          {/* 다른 달을 보고 있을 때만: 오늘이 있는 달로 돌아가기 */}
          {!isThisMonth && (
            <button type="button" className="today-btn room-today" onClick={goToday} aria-label="오늘로 이동">오늘</button>
          )}
        </div>
        {monthChars.length === 0 && <p className="gather-empty">이 달에는 아직 챠카몬이 없어요</p>}
      </div>

      {/* 달력 팝업: 계절 배경을 반투명하게 깔고, 카드가 토글 뒤에서 튀어나옴 */}
      <div className="cal-backdrop" onClick={() => setView('gather')} aria-hidden="true" {...backdropSwipe} />
      <div className="cal-sheet" aria-hidden={!open} inert={open ? undefined : ''}>
        <h1 className="cal-owner">{userName}님의 캘린더</h1>
          <section className="cal-card" style={{ '--card-h': cardH }} {...cardSwipe}>
            <svg className="cal-card-bg" viewBox={`-6 -2 ${CARD_W + 12} ${cardH + 12}`} aria-hidden="true">
              <defs>
                <linearGradient id="cal-card-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--s-card1)" />
                  <stop offset="1" stopColor="var(--s-card2)" />
                </linearGradient>
              </defs>
              <path d={cardPath(cardH)} transform="translate(0 6)" fill="var(--s-shadow)" />
              <path d={cardPath(cardH)} fill="none" stroke="var(--s-cardLine)" strokeWidth="7" />
              <path d={cardPath(cardH)} fill="url(#cal-card-fill)" stroke="#fffefc" strokeWidth="4" />
            </svg>
            {season.decos.map((d, i) => (
              <img
                key={i}
                className="cal-deco"
                src={d.src}
                alt=""
                draggable={false}
                style={{
                  '--x': d.left, '--w': d.w, '--r': `${d.rot ?? 0}deg`,
                  ...(d.top !== undefined ? { '--top': d.top } : { '--bottom': d.bottom }),
                }}
              />
            ))}

            <header className="cal-head">
              <div className="cal-ym">
                <p className="cal-year">{year}</p>
                <h2 className="cal-month">{theme.name}</h2>
              </div>
              <div className="cal-arrows">
                {/* 오늘이 있는 달로 바로 이동 (이미 이번 달이면 흐리게) */}
                <button type="button" className="today-btn" onClick={goToday} disabled={isThisMonth} aria-label="오늘로 이동">오늘</button>
                <button type="button" className="month-arrow" onClick={() => moveMonth(-1)} aria-label="이전 달"><Chevron dir="left" /></button>
                <button type="button" className="month-arrow" onClick={() => moveMonth(1)} aria-label="다음 달"><Chevron dir="right" /></button>
              </div>
            </header>

            <div className="weekdays">
              {WEEKDAYS.map((w, i) => <span key={i}>{w}</span>)}
            </div>
            <div className={`grid ${slide ? `slide-${slide}` : ''}`} key={`${year}-${month}`}>
              {cells.map((c, i) => {
                if (typeof c === 'object') {
                  return (
                    <span key={i} className="cell other" aria-hidden="true">
                      <span className="num">{c.other}</span>
                    </span>
                  );
                }
                const d = c;
                const rec = records[dateKey(year, month, d)];
                return (
                  <button
                    key={i}
                    className={`cell ${isToday(d) ? 'today' : ''} ${rec ? 'has-char' : ''}`}
                    onClick={() => selectDay(d)}
                  >
                    <span className="num">{d}</span>
                    {rec && (
                      <span className="room">
                        <MovingChar character={rec} playing={tapped === rec.id} onPlayEnd={() => setTapped(null)} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
      </div>

      {viewBar}
    </div>
  );
}
