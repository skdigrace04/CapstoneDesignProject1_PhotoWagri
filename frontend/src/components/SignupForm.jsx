
import { useRef, useState } from 'react';

function SignupForm({ onBack, onSignupComplete }) {
  const formRef = useRef(null);
  const [idChecked, setIdChecked] = useState(false);

  function resetCheck() {
    setIdChecked(false);
  }

  async function checkID() {
    const form = formRef.current;
    const id = form.custom_id.value.trim();

    if (!id) {
      alert('아이디를 입력해주세요.');
      return;
    }

    if (!/^[A-Za-z0-9]+$/.test(id)) {
      alert('아이디는 영문, 숫자만 사용할 수 있습니다.');
      return;
    }

    try {
      const response = await fetch(
        `/check_id.php?id=${encodeURIComponent(id)}`
      );
      const data = await response.json();

      if (data.available) {
        alert('사용 가능한 아이디입니다.');
        setIdChecked(true);
      } else {
        alert('이미 사용 중인 아이디입니다.');
        setIdChecked(false);
      }
    } catch (error) {
      alert('중복 확인 중 오류가 발생했습니다.');
    }
  }

  async function checkform(event) {
  event.preventDefault();

  // 기존 아이디, 비밀번호, 이름, 생년월일,
  // 성별, 전화번호, 이메일 검사 코드는 그대로 유지
    const form = formRef.current;
    const id = form.custom_id.value.trim();
    const pwd = form.custom_pwd.value;
    const pwdCheck = form.custom_pwd_check.value;
    const name = form.custom_name.value.trim();
    const birthValue = form.custom_birth.value;
    const gender = form.querySelector(
      'input[name="custom_gender"]:checked'
    );
    const phone = form.custom_phone.value.trim();
    const email = form.custom_email.value.trim();

    if (!id) {
      alert('아이디를 입력해주세요.');
      event.preventDefault();
      return;
    }

    if (!idChecked) {
      alert('아이디 중복확인을 해주세요.');
      event.preventDefault();
      return;
    }

    if (!/^[A-Za-z0-9]+$/.test(id)) {
      alert('아이디는 영문, 숫자만 사용할 수 있습니다.');
      event.preventDefault();
      return;
    }

    if (!pwd) {
      alert('비밀번호를 입력해주세요.');
      event.preventDefault();
      return;
    }

    const pwdPattern =
      /^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[!@#$%^&*]).{8,}$/;

    if (!pwdPattern.test(pwd)) {
      alert('비밀번호는 8자 이상이며 영문, 숫자, 특수문자로 이루어져야 합니다.');
      event.preventDefault();
      return;
    }

    if (!pwdCheck) {
      alert('비밀번호 확인을 입력해주세요.');
      event.preventDefault();
      return;
    }

    if (pwd !== pwdCheck) {
      alert('비밀번호가 일치하지 않습니다.');
      event.preventDefault();
      return;
    }

    if (!name) {
      alert('이름을 입력해주세요.');
      event.preventDefault();
      return;
    }

    if (!birthValue) {
      alert('생년월일을 입력해주세요.');
      event.preventDefault();
      return;
    }

    const birth = new Date(`${birthValue}T00:00:00`);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();

    if (
      today.getMonth() < birth.getMonth() ||
      (today.getMonth() === birth.getMonth() &&
        today.getDate() < birth.getDate())
    ) {
      age--;
    }

    if (age < 14) {
      alert('만 14세 이상만 가입 가능합니다.');
      event.preventDefault();
      return;
    }

    if (!gender) {
      alert('성별을 선택해주세요.');
      event.preventDefault();
      return;
    }

    if (!phone) {
      alert('연락처를 입력해주세요.');
      event.preventDefault();
      return;
    }

    if (!/^010-\d{4}-\d{4}$/.test(phone)) {
      alert('연락처는 010-0000-0000 형식으로 입력해주세요.');
      event.preventDefault();
      return;
    }

    if (!email) {
      alert('이메일을 입력해주세요.');
      event.preventDefault();
      return;
    }

    const emailPattern =
      /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

    if (!emailPattern.test(email)) {
      alert('올바른 이메일 형식이 아닙니다.');
      event.preventDefault();
      return;
    }

        try {
      const form = formRef.current;

      const response = await fetch('/post.php', {
        method: 'POST',
        body: new FormData(form),
      });

      const data = await response.json();

      if (data.success) {
        alert('회원가입이 완료되었습니다.');
        onSignupComplete();
      } else {
        alert(data.message || '회원가입에 실패했습니다.');
      }
    } catch (error) {
      alert('회원가입 요청 중 오류가 발생했습니다. 다시 시도해주세요.');
    }
  }


  return (
    <div className="signup-screen">
      {/* 상단 '< 회원가입' 헤더 (로그인 화면과 동일한 스타일) */}
      <button
        type="button"
        className="signup-header"
        onClick={onBack}
        aria-label="뒤로가기"
      >
        <img
          className="signup-header-arrow"
          src="/images/signupform_back.png"
          alt=""
        />
        <img
          className="signup-header-text"
          src="/images/signupform_title.png"
          alt=""
        />
      </button>

      <div className="signup-scroll">
      <div className="signup-container">
        <h2 className="signup-card-title">
          <img src="/images/signupform_cardtitle.png" alt="회원가입" />
        </h2>

        <form
          ref={formRef}
          name="signup"
          action="/post.php"
          method="post"
          onSubmit={checkform}
        >
          <div className="form-row">
            <label htmlFor="custom_id">아이디</label>

            <div className="id-box">
              <input
                id="custom_id"
                type="text"
                name="custom_id"
                onChange={resetCheck}
              />

              <input
                type="button"
                value="중복 확인"
                className="check-btn"
                onClick={checkID}
              />
            </div>
          </div>

          <div className="form-row">
            <label htmlFor="custom_pwd">비밀번호</label>
            <input
              id="custom_pwd"
              type="password"
              name="custom_pwd"
            />
          </div>

          <div className="form-row">
            <label htmlFor="custom_pwd_check">비밀번호 확인</label>
            <input
              id="custom_pwd_check"
              type="password"
              name="custom_pwd_check"
            />
          </div>

          <div className="form-row">
            <label htmlFor="custom_name">이름</label>
            <input
              id="custom_name"
              type="text"
              name="custom_name"
            />
          </div>

          <div className="form-row">
            <label htmlFor="custom_birth">생년월일</label>
            <input
              id="custom_birth"
              type="date"
              name="custom_birth"
              data-empty="true"
              onChange={(e) => {
                // 날짜를 고르기 전에는 회색(placeholder 색)으로 표시
                e.target.dataset.empty = e.target.value ? 'false' : 'true';
              }}
            />
          </div>

          <div className="form-row">
            <label>성별</label>

            <div className="gender-box">
              <label>
                <input
                  type="radio"
                  name="custom_gender"
                  value="남성"
                />
                남성
              </label>

              <label>
                <input
                  type="radio"
                  name="custom_gender"
                  value="여성"
                />
                여성
              </label>

              <label>
                <input
                  type="radio"
                  name="custom_gender"
                  value="공개안함"
                />
                공개안함
              </label>
            </div>
          </div>

          <div className="form-row">
            <label htmlFor="custom_phone">전화번호</label>
            <input
              id="custom_phone"
              type="tel"
              name="custom_phone"
              placeholder="010-0000-0000"
            />
          </div>

          <div className="form-row">
            <label htmlFor="custom_email">이메일</label>
            <input
              id="custom_email"
              type="email"
              name="custom_email"
              placeholder="example@email.com"
            />
          </div>

          <input
            type="submit"
            value="회원가입"
            className="signup-btn"
          />
        </form>
      </div>
      </div>
    </div>
  );
}

export default SignupForm;
