import { useMemo, useState } from 'react';
import { getTheme } from '../data/themes.js';
import { dateKey, getMonthRecords } from '../data/records.js';
import CharacterDetail from './CharacterDetail.jsx';
import RoomScene from './RoomScene.jsx';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export default function CalendarPage({ onWrite }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [view, setView] = useState('calendar'); // calendar | gather (모아보기)
  const [detail, setDetail] = useState(null);

  const theme = getTheme(month);
  const records = useMemo(() => getMonthRecords(year, month), [year, month]);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const collected = Object.keys(records).length;

  const isToday = (d) => year === now.getFullYear() && month === now.getMonth() && d === now.getDate();

  const moveMonth = (delta) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const selectDay = (d) => {
    const rec = records[dateKey(year, month, d)];
    if (rec) setDetail({ ...rec, date: new Date(year, month, d) });
    else onWrite(new Date(year, month, d));
  };

  if (detail) {
    const { character, note, date } = detail;
    return (
      <CharacterDetail
        character={character}
        collected
        record={{ date, note, photos: [] }}
        onBack={() => setDetail(null)}
      />
    );
  }

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);

  const sortedRecords = Object.entries(records).sort(([a], [b]) => (a < b ? -1 : 1));

  const themeVars = {
    '--bg': theme.bg,
    '--paper': theme.paper,
    '--line': theme.line,
    '--title': theme.title,
    '--faint': theme.faint,
    '--today': theme.today,
  };

  // 하단 바: 캘린더/모아보기 토글 + 이 달의 차카몬 진행도 (두 화면 공통)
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
        <span>이 달의 차카몬</span>
        <span className="count">{collected} / {daysInMonth}</span>
        <div className="bar"><div style={{ width: `${(collected / daysInMonth) * 100}%` }} /></div>
      </div>
    </div>
  );

  // 모아보기: 월별 방 그림 안에 이 달의 차카몬이 놓임
  if (view === 'gather') {
    return (
      <div className="calendar-page is-gather" style={themeVars}>
        <div className="room">
          <RoomScene
            month={month}
            decos={theme.top}
            records={sortedRecords}
            onSelect={(key, rec) => setDetail({ ...rec, date: new Date(year, month, Number(key.slice(8))) })}
          />
          <div className="room-head">
            <p className="month-year">{year}</p>
            <div className="month-head">
              <button type="button" className="month-arrow" onClick={() => moveMonth(-1)} aria-label="이전 달">‹</button>
              <h1 className="room-title">{theme.name}</h1>
              <button type="button" className="month-arrow" onClick={() => moveMonth(1)} aria-label="다음 달">›</button>
            </div>
          </div>
          {sortedRecords.length === 0 && <p className="gather-empty">이 달에는 아직 차카몬이 없어요</p>}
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
          <button type="button" className="month-arrow" onClick={() => moveMonth(-1)} aria-label="이전 달">‹</button>
          <h1 className="month-title">{theme.name}</h1>
          <button type="button" className="month-arrow" onClick={() => moveMonth(1)} aria-label="다음 달">›</button>
        </div>
      </section>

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
                {rec && <span className="stamp">{rec.character.emoji}</span>}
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
