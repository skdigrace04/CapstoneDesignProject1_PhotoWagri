import { useMemo, useState } from 'react';
import { getTheme } from '../data/themes.js';
import { dateKey, getMonthRecords } from '../data/records.js';
import SubPage from './SubPage.jsx';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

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
      <SubPage title="캐릭터 상세" onBack={() => setDetail(null)}>
        <div className="detail">
          <div className="detail-emoji">{character.emoji}</div>
          <h3>{character.name}</h3>
          <p>{character.desc}</p>
          <p className="detail-note">
            {date.getFullYear()}.{date.getMonth() + 1}.{date.getDate()} · "{note}"
          </p>
        </div>
      </SubPage>
    );
  }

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
        </>
      ) : (
        <div className="gather">
          {sortedRecords.length === 0 && <p className="gather-empty">이 달에는 아직 차카몬이 없어요</p>}
          {sortedRecords.map(([key, rec]) => (
            <button
              key={key}
              className="gather-card"
              onClick={() => setDetail({ ...rec, date: new Date(year, month, Number(key.slice(8))) })}
            >
              <span className="gather-emoji">{rec.character.emoji}</span>
              <span className="gather-name">{rec.character.name}</span>
              <span className="gather-date">{Number(key.slice(8))}일</span>
            </button>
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
