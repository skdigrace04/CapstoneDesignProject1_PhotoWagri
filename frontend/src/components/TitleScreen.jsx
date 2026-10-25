export default function TitleScreen({ onStart, onLogin }) {
  return (
    <div className="title-screen">
      <div className="title-main">
        <div className="title-logo">APP LOGO</div>
        <p className="title-tagline">
          일상의 순간이
          <br />
          특별한 친구로!
        </p>
      </div>
      <div className="title-buttons">
        <button className="title-btn" onClick={onStart}>시작하기</button>
        <button className="title-btn" onClick={onLogin}>로그인</button>
      </div>
    </div>
  );
}
