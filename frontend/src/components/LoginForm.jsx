
import { useState } from 'react';

function LoginForm({ onSignup, onLoginSuccess }) {
  const [userId, setUserId] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function checkform(e) {
    e.preventDefault();

    if (!userId.trim()) {
      alert('아이디를 입력해주세요.');
      return;
    }

    if (!userPassword) {
      alert('비밀번호를 입력해주세요.');
      return;
    }

    if (loading) return;

    setLoading(true);

    try {
      const formData = new FormData(e.currentTarget);

      const response = await fetch('/login.php', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      const data = await response.json();

      if (response.ok && data.success) {
        alert('로그인 되었습니다.');
        onLoginSuccess();
      } else {
        alert(data.message || '아이디 또는 비밀번호가 올바르지 않습니다.');
      }
    } catch (error) {
      alert('로그인 요청 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-screen">
      {/* 로그인 화면 배경 */}
      <img
        className="login-layer"
        src="/images/loginform.png"
        alt=""
        style={{ objectFit: 'contain' }}
      />

      {/* 상단 로그인 제목 이미지 */}
      <img
        className="login-layer"
        src="/images/loginform_header.png"
        alt=""
      />

      {/* 로그인 버튼 이미지 */}
      <img
        className="login-layer"
        src="/images/loginform_login.png"
        alt=""
      />

      {/* 회원가입 버튼 이미지 */}
      <img
        className="login-layer"
        src="/images/loginform_signup.png"
        alt=""
      />

      {/* 실제 입력 및 클릭 영역 */}
      <form
        className="login-form-overlay"
        name="login_form"
        onSubmit={checkform}
      >
        <input
          className="login-id-input"
          type="text"
          name="user_id"
          placeholder=" "
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
        />

        <input
          className="login-password-input"
          type="password"
          name="user_password"
          placeholder=" "
          value={userPassword}
          onChange={(e) => setUserPassword(e.target.value)}
        />

        <button
          type="submit"
          className="login-click-area"
          disabled={loading}
          aria-label="로그인"
        />
      </form>

      <button
        type="button"
        className="signup-click-area"
        onClick={onSignup}
        aria-label="회원가입"
      />
    </div>
  );
}

export default LoginForm;