import titleBg from '../assets/title-bg.webp';

// 타이틀 일러스트(로고 포함)를 배경으로 깔고 버튼만 올린다
export default function TitleScreen({ onStart, onLogin }) {
  return (
    <div className="title-screen">
      <img className="title-bg" src={titleBg} alt="포토와그리" />
      <div className="title-buttons">
        <button className="title-start" onClick={onStart}>시작하기</button>
        <button className="title-login" onClick={onLogin}>로그인</button>
      </div>
    </div>
  );
}
