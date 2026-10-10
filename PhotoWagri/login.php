<?php

session_start();

include './dbconn.php';

$id = $_POST['user_id'];
$pwd = $_POST['user_password'];

$query = "
SELECT *
FROM info
WHERE id='$id'
AND pwd='$pwd'
";

$result = mysqli_query($connect,$query);

$num = mysqli_num_rows($result);

if($num){

    $_SESSION['userid']=$id;

    echo "
    <script>
    alert('로그인 되었습니다.');
    location.href='./main.php';
    </script>
    ";

}

else{

    echo "
    <script>
    alert('아이디 또는 비밀번호가 올바르지 않습니다.');
    location.href='./login_form.php';
    </script>
    ";
}

?>