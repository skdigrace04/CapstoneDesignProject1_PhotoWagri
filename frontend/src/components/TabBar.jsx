// 하단 탭 아이콘 (선 아이콘, 색은 currentColor → CSS에서 활성/비활성 색 지정)
const ICONS = {
  calendar: (
    <>
      <path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
    </>
  ),
  dex: (
    <>
      <path d="M12 7v14" />
      <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
    </>
  ),
  exchange: (
    <>
      <circle cx="9" cy="7" r="4" />
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <path d="M16 3.1a4 4 0 0 1 0 7.8" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.9" />
    </>
  ),
  my: (
    <>
      <circle cx="12" cy="7" r="4" />
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    </>
  ),
  camera: (
    <>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" />
      <circle cx="12" cy="13" r="3" />
    </>
  ),
};

const TABS = [
  { id: 'calendar', label: '홈' },
  { id: 'dex', label: '도감' },
  { id: 'exchange', label: '친구' },
  { id: 'my', label: '마이' },
];

function Icon({ name }) {
  return (
    <svg
      className="tab-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

// disabled: 캐릭터 생성 중에는 이동 막기
export default function TabBar({ tab, onChange, onWrite, disabled = false }) {
  const render = (t) => (
    <button
      key={t.id}
      type="button"
      className={`tab ${tab === t.id ? 'active' : ''}`}
      disabled={disabled}
      onClick={() => onChange(t.id)}
      aria-current={tab === t.id ? 'page' : undefined}
    >
      <Icon name={t.id} />
      <span className="tab-label">{t.label}</span>
    </button>
  );
  return (
    <nav className={`tabbar ${disabled ? 'locked' : ''}`}>
      {TABS.slice(0, 2).map(render)}
      <button type="button" className="tab-center" disabled={disabled} onClick={onWrite} aria-label="기록하기">
        <Icon name="camera" />
      </button>
      {TABS.slice(2).map(render)}
      {/* 하단 홈 인디케이터 바 (장식) */}
      <span className="tabbar-indicator" aria-hidden="true" />
    </nav>
  );
}
