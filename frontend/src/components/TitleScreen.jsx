
export default function TitleScreen({ onStart, onLogin }) {
  return (
    <div className="title-screen">
      <img className="title-layer" src="/images/main_bg.png" alt="" />
      <img className="title-layer" src="/images/login_button.png" alt="" />
      <img className="title-layer" src="/images/signup_button.png" alt="" />

      <button
        type="button"
        className="title-click-area login-area"
        onClick={() => {
          console.log("로그인 클릭");
          onLogin();
        }}
        aria-label="로그인"
      />

      <button
        type="button"
        className="title-click-area signup-area"
        onClick={() => {
          console.log("회원가입 클릭");
          onStart();
        }}
        aria-label="회원가입"
      />
    </div>
  );
}