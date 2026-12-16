// 탭 안쪽 화면 공통 틀: 헤더(뒤로가기·제목) + 스크롤 본문 + 하단 버튼 영역
export default function Screen({ title, onBack, right, footer, className = '', children }) {
  return (
    <div className={`screen ${className}`}>
      <header className="screen-header">
        {onBack && (
          <button onClick={onBack} aria-label="뒤로가기">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
          </button>
        )}
        <h2>{title}</h2>
        {right}
      </header>
      <div className="screen-body">{children}</div>
      {footer && <div className="screen-footer">{footer}</div>}
    </div>
  );
}
