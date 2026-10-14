export default function SubPage({ title, onBack, children }) {
  return (
    <div className="subpage">
      <header className="subpage-header">
        <button onClick={onBack} aria-label="뒤로가기">←</button>
        <h2>{title}</h2>
      </header>
      <div className="subpage-body">{children}</div>
    </div>
  );
}
