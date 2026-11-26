const TABS = [
  { id: 'calendar', label: '캘린더', icon: '📅' },
  { id: 'dex', label: '도감', icon: '📖' },
  { id: 'exchange', label: '교환', icon: '🔄' },
  { id: 'my', label: '마이', icon: '👤' },
];

// disabled: 캐릭터 생성 중에는 이동 막기
export default function TabBar({ tab, onChange, onWrite, disabled = false }) {
  const render = (t) => (
    <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} disabled={disabled} onClick={() => onChange(t.id)}>
      <span className="tab-icon">{t.icon}</span>
      <span>{t.label}</span>
    </button>
  );
  return (
    <nav className={`tabbar ${disabled ? 'locked' : ''}`}>
      {TABS.slice(0, 2).map(render)}
      <button className="tab-center" disabled={disabled} onClick={onWrite} aria-label="기록하기">
        📷
      </button>
      {TABS.slice(2).map(render)}
    </nav>
  );
}
