<meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />

<html>
<head>
<title>회원가입</title>

<link rel="stylesheet" href="./style/signup.css">

<script>
var idChecked = false;

function checkform(){

    if(!document.signup.custom_id.value){
            alert("아이디를 입력해주세요.");
            return;
        }

    if(!idChecked)
    {
        alert("아이디 중복확인을 해주세요.");
        return;
    }

    var idPattern = /^[A-Za-z0-9]+$/;

    if(!idPattern.test(document.signup.custom_id.value))
    {
        alert("아이디는 영문, 숫자만 사용할 수 있습니다.");
        return;
    }

    if(!document.signup.custom_pwd.value){
        alert("비밀번호를 입력해주세요.");
        return;
    }

    var pwdPattern = /^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[!@#$%^&*]).{8,}$/;

    if(!pwdPattern.test(document.signup.custom_pwd.value))
    {
        alert("비밀번호는 8자 이상이며 영문, 숫자, 특수문자로 이루어져야 합니다.");
        return;
    }

    if(!document.signup.custom_pwd_check.value)
    {
        alert("비밀번호 확인을 입력해주세요.");
        return;
    }

    if(document.signup.custom_pwd.value !=
    document.signup.custom_pwd_check.value)
    {
        alert("비밀번호가 일치하지 않습니다.");
        return;
    }

    if(!document.signup.custom_name.value){
        alert("이름을 입력해주세요.");
        return;
    }

    if(!document.signup.custom_birth.value)
    {
        alert("생년월일을 입력해주세요.");
        return;
    }

    var birth = new Date(document.signup.custom_birth.value);
    var today = new Date();

    var age = today.getFullYear() - birth.getFullYear();

    if(
        today.getMonth() < birth.getMonth() ||
        (
            today.getMonth() == birth.getMonth() &&
            today.getDate() < birth.getDate()
        )
    )
    {
        age--;
    }

    if(age < 14)
    {
        alert("만 14세 이상만 가입 가능합니다.");
        return;
    }

    var genderChecked = false;

    for(var i=0; i<document.signup.custom_gender.length; i++)
    {
        if(document.signup.custom_gender[i].checked)
        {
            genderChecked = true;
        }
    }

    if(!genderChecked)
    {
        alert("성별을 선택해주세요.");
        return;
    }

    if(!document.signup.custom_phone.value){
        alert("연락처를 입력해주세요.");
        return;
    }

    var phonePattern = /^010-\d{4}-\d{4}$/;

        if(!phonePattern.test(document.signup.custom_phone.value))
        {
            alert("연락처는 010-0000-0000 형식으로 입력해주세요.");
            return;
        }

    if(!document.signup.custom_email.value){
        alert("이메일을 입력해주세요.");
        return;
    }
    
    var emailPattern =
    /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

    if(!emailPattern.test(document.signup.custom_email.value))
    {
        alert("올바른 이메일 형식이 아닙니다.");
        return;
    }

    document.signup.submit();
}

function resetCheck()
{
    idChecked = false;
}

function checkID()
{
    var id = document.signup.custom_id.value;

    if(!id)
    {
        alert("아이디를 입력해주세요.");
        return;
    }


    fetch("./check_id.php?id=" + encodeURIComponent(id))
        .then(response => response.json())
        .then(data => {
            if (data.available) {
                alert("사용 가능한 아이디입니다.");
                idChecked = true;
            } else {
                alert("이미 사용 중인 아이디입니다.");
                idChecked = false;
            }
        })
        .catch(error => {
            alert("중복 확인 중 오류가 발생했습니다.");
        });
}

</script>

</head>

<body>

<a href="main.php" class="signup-logo">
🎬 포토와그리
</a>

<div class="signup-container">



<h2>회원가입</h2>

<form name="signup"
        action="./post.php"
        method="post">

<div class="form-row">
    <label>아이디</label>

    <div class="id-box">
        <input type="text"
                name="custom_id"
                onchange="resetCheck();">

        <input type="button"
                value="중복 확인"
                class="check-btn"
                onclick="checkID();">
    </div>
</div>

<div class="form-row">
    <label>비밀번호</label>
    <input type="password" name="custom_pwd">
</div>

<div class="form-row">
    <label>비밀번호 확인</label>
    <input type="password" name="custom_pwd_check">
</div>

<div class="form-row">
    <label>이름</label>
    <input type="text" name="custom_name">
</div>

<div class="form-row">
    <label>생년월일</label>
    <input type="date" name="custom_birth">
</div>

<div class="form-row">
    <label>성별</label>

    <div class="gender-box">

        <input type="radio"
                name="custom_gender"
                value="남성"> 남성

        <input type="radio"
                name="custom_gender"
                value="여성"> 여성

        <input type="radio"
                name="custom_gender"
                value="공개안함"> 공개안함

    </div>
</div>

<div class="form-row">
    <label>전화번호</label>
    <input type="tel"
            name="custom_phone"
            placeholder="010-0000-0000">
</div>

<div class="form-row">
    <label>이메일</label>
    <input type="email"
            name="custom_email"
            placeholder="example@email.com">
</div>

<input type="button"
        value="회원가입"
        class="signup-btn"
        onclick="checkform();">

</form>

</div>

</body>
</html>