import { useEffect, useMemo, useState } from 'react';
import { getTheme } from '../data/themes.js';
import { dateKey } from '../data/records.js';
import { byDate, inMonth } from '../data/myCharacters.js';
import { useAppData } from '../state/AppData.jsx';
import useCharacterMotion from '../hooks/useCharacterMotion.js';
import RoomScene from './RoomScene.jsx';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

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

export default function CalendarPage({ onWrite }) {
  const now = new Date();
  const { characters } = useAppData();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [view, setView] = useState('calendar'); // calendar | gather (모아보기)
  const [tapped, setTapped] = useState(null); // 방금 터치한 캐릭터 id (터치 모션 재생 중)

  const theme = getTheme(month);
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

  const moveMonth = (delta) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  // 캐릭터가 있는 날짜: 터치 모션만 (상세페이지는 도감에서) / 빈 날짜: 기록하기
  const selectDay = (d) => {
    const rec = records[dateKey(year, month, d)];
    if (rec) setTapped(rec.id);
    else onWrite(new Date(year, month, d));
  };

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);

  const themeVars = {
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
      <div className={`view-toggle is-${view}`} role="tablist" aria-label="보기 방식">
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

  // 모아보기: 월별 방 그림 안에 이 달의 챠카몬이 놓임 (터치하면 통통)
  if (view === 'gather') {
    return (
      <div className="calendar-page is-gather" style={themeVars}>
        <div className="gather-room">
          <RoomScene month={month} decos={theme.top} characters={monthChars} />
          <div className="room-head">
            <p className="month-year">{year}</p>
            <div className="month-head">
              <button type="button" className="month-arrow" onClick={() => moveMonth(-1)} aria-label="이전 달"><Chevron dir="left" /></button>
              <h1 className="room-title">{theme.name}</h1>
              <button type="button" className="month-arrow" onClick={() => moveMonth(1)} aria-label="다음 달"><Chevron dir="right" /></button>
            </div>
          </div>
          {monthChars.length === 0 && <p className="gather-empty">이 달에는 아직 챠카몬이 없어요</p>}
        </div>
        {viewBar}
      </div>
    );
  }

  return (
    <div className="calendar-page" style={themeVars}>
      <section className="hero">
        {theme.top.map((e, i) => (
          <span key={i} className={`deco deco-${i}`}>{e}</span>
        ))}
        <p className="hero-text">{theme.concept}</p>
        <p className="month-year">{year}</p>
        <div className="month-head">
          <button type="button" className="month-arrow" onClick={() => moveMonth(-1)} aria-label="이전 달"><Chevron dir="left" /></button>
          <h1 className="month-title">{theme.name}</h1>
          <button type="button" className="month-arrow" onClick={() => moveMonth(1)} aria-label="다음 달"><Chevron dir="right" /></button>
        </div>
      </section>

      <div className="weekdays">
        {WEEKDAYS.map((w, i) => <span key={i}>{w}</span>)}
      </div>
      {/* 달력 영역은 항상 6주 높이만큼 자리를 잡음 → 5주인 달도 아래 챠카몬/월 이동 위치 고정 */}
      <div className="calendar-area">
        <div className="grid">
          {cells.map((d, i) => {
            const rec = d && records[dateKey(year, month, d)];
            return (
              <button
                key={i}
                className={`cell ${d ? '' : 'blank'} ${d && isToday(d) ? 'today' : ''}`}
                disabled={!d}
                onClick={() => d && selectDay(d)}
              >
                {d && <span className="num">{d}</span>}
                {rec && (
                  <span className="room">
                    <MovingChar character={rec} playing={tapped === rec.id} onPlayEnd={() => setTapped(null)} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {viewBar}

      <div className="bottom-deco">
        {theme.bottom.map((e, i) => <span key={i}>{e}</span>)}
      </div>
    </div>
  );
}
