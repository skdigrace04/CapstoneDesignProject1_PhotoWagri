<meta http-equiv="Content-Type" content="text/html; charset=UTF-8" /> 
<html>
<head>
<title>Log in (Sign in)</title>

<link rel="stylesheet" href="./style/login_form.css">

<script>
  function checkform() {
    if (!document.login_form.user_id.value) {
      alert(' 아이디를 입력해주세요. ');
      document.login_form.user_id.focus();
      return;
    }
    else if (!document.login_form.user_password.value) {
      alert(' 비밀번호를 입력해주세요. ');
      document.login_form.user_password.focus();
      return;
    }

    document.login_form.submit();
  }
</script>
</head>
<body>



<a href="main.php" class="login-logo">
🎬 포토와그리
</a>

<div class="login-container">

<h2>로그인</h2>

<form action="./login.php"
      name="login_form"
      method="post">

<div class="input-group">
<input type="text"
        name="user_id"
        placeholder="아이디">
</div>

<div class="input-group">
<input type="password"
        name="user_password"
        placeholder="비밀번호">
</div>

<input type="button"
        value="로그인"
        class="login-btn"
        onclick="checkform();">

</form>

<div class="signup-link">

<br>
회원이 아니신가요?

<br><br>

<input type="button"
        value="회원가입"
        class="signup-btn"
        onclick="location.href='signup.php';">

</div>

</div>

</body>