<?php

include './dbconn.php';

$userid   = $_POST['custom_id'];
$userpwd  = $_POST['custom_pwd'];
$username = $_POST['custom_name'];
$userbirth=$_POST['custom_birth'];
$usergender = $_POST['custom_gender'];
$userphone = $_POST['custom_phone'];
$useremail = $_POST['custom_email'];

$check_query = "
SELECT *
FROM info
WHERE id='$userid'
";

$check_result = mysqli_query($connect, $check_query);

if(mysqli_num_rows($check_result) > 0)
{
    echo "
    <script>
    alert('이미 사용중인 아이디입니다.');
    history.back();
    </script>
    ";
    exit();
}

$query = "
INSERT INTO info(id, pwd, name, birth, gender, phone, email)
VALUES('$userid','$userpwd','$username','$userbirth','$usergender','$userphone','$useremail')
";

mysqli_query($connect, $query);

echo "
<script>
alert('회원가입이 완료되었습니다.');
location.href='./login_form.php';
</script>
";

?>