import { useMemo, useState } from 'react';
import { getTheme } from '../data/themes.js';
import { dateKey } from '../data/records.js';
import { byDate, inMonth } from '../data/myCharacters.js';
import { useAppData } from '../state/AppData.jsx';
import useIdleMotion from '../hooks/useIdleMotion.js';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

// 움직이는 캐릭터 이미지: 평소엔 숨쉬기/살랑살랑을 무작위로 번갈아, playing 이면 터치 모션
function MovingChar({ character, className, playing = false, onPlayEnd }) {
  const idle = useIdleMotion();
  return (
    <img
      className={`${className} ${playing ? 'tap' : idle.className}`}
      style={playing ? undefined : idle.style}
      src={character.image}
      alt={character.name}
      draggable={false}
      onAnimationIteration={idle.onAnimationIteration}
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
  // 날짜 → 캐릭터. 날짜 칸 = 그 캐릭터의 방
  const records = useMemo(() => byDate(inMonth(characters, year, month)), [characters, year, month]);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const collected = Object.keys(records).length;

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

  const sortedRecords = Object.entries(records).sort(([a], [b]) => (a < b ? -1 : 1));

  return (
    <div
      className="calendar-page"
      style={{
        '--bg': theme.bg,
        '--paper': theme.paper,
        '--line': theme.line,
        '--title': theme.title,
        '--faint': theme.faint,
        '--today': theme.today,
      }}
    >
      <section className="hero">
        {theme.top.map((e, i) => (
          <span key={i} className={`deco deco-${i}`}>{e}</span>
        ))}
        <p className="hero-text">{theme.concept}</p>
        <button
          className="view-toggle"
          onClick={() => setView(view === 'calendar' ? 'gather' : 'calendar')}
        >
          {view === 'calendar' ? '모아보기' : '캘린더'}
        </button>
        <h1 className="month-title">{theme.name}</h1>
      </section>

      {view === 'calendar' ? (
        <>
          <div className="weekdays">
            {WEEKDAYS.map((w, i) => <span key={i}>{w}</span>)}
          </div>
          {/* 달력 영역은 항상 6주 높이만큼 자리를 잡음 → 5주인 달도 아래 차카몬/월 이동 위치 고정 */}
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
                      <MovingChar
                        character={rec}
                        className="room-char"
                        playing={tapped === rec.id}
                        onPlayEnd={() => setTapped(null)}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          </div>
        </>
      ) : (
        <div className="gather">
          {sortedRecords.length === 0 && <p className="gather-empty">이 달에는 아직 차카몬이 없어요</p>}
          {/* 지금은 목록만. 2단계에서 방 안을 돌아다니는 모아보기로 바뀜 */}
          {sortedRecords.map(([key, rec]) => (
            <div key={key} className="gather-card">
              <MovingChar character={rec} className="gather-img" />
              <span className="gather-name">{rec.name}</span>
              <span className="gather-date">{Number(key.slice(8))}일</span>
            </div>
          ))}
        </div>
      )}

      <div className="progress-box">
        <span>이 달의 차카몬</span>
        <span className="count">{collected} / {daysInMonth}</span>
        <div className="bar"><div style={{ width: `${(collected / daysInMonth) * 100}%` }} /></div>
      </div>

      <div className="month-nav">
        <button onClick={() => moveMonth(-12)} aria-label="이전 해">«</button>
        <button onClick={() => moveMonth(-1)} aria-label="이전 달">‹</button>
        <strong>{month + 1}</strong>
        <button onClick={() => moveMonth(1)} aria-label="다음 달">›</button>
        <button onClick={() => moveMonth(12)} aria-label="다음 해">»</button>
        <span className="year">{year}</span>
      </div>

      <div className="bottom-deco">
        {theme.bottom.map((e, i) => <span key={i}>{e}</span>)}
      </div>
    </div>
  );
}
