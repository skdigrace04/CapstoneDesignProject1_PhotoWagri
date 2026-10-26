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
    <>
      <div className="login-container">
        <h2>로그인</h2>

        <form
          name="login_form"
          onSubmit={checkform}
        >
          <div className="input-group">
            <input
              type="text"
              name="user_id"
              placeholder="아이디"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            />
          </div>

          <div className="input-group">
            <input
              type="password"
              name="user_password"
              placeholder="비밀번호"
              value={userPassword}
              onChange={(e) => setUserPassword(e.target.value)}
            />
          </div>

          <input
            type="submit"
            value="로그인"
            className="login-btn"
            disabled={loading}
          />
        </form>

        <div className="signup-link">
          <br />
          회원이 아니신가요?
          <br />
          <br />

          <input
            type="button"
            value="회원가입"
            className="login-signup-btn"
            onClick={onSignup}
          />
        </div>
      </div>
    </>
  );
}

export default LoginForm;