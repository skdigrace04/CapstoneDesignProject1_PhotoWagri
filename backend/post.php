<?php

include './dbconn.php';

header('Content-Type: application/json; charset=UTF-8');

$userid = $_POST['custom_id'] ?? '';
$userpwd = $_POST['custom_pwd'] ?? '';
$username = $_POST['custom_name'] ?? '';
$userbirth = $_POST['custom_birth'] ?? '';
$usergender = $_POST['custom_gender'] ?? '';
$userphone = $_POST['custom_phone'] ?? '';
$useremail = $_POST['custom_email'] ?? '';

// 필수 입력값 확인
if (
    $userid === '' || $userpwd === '' || $username === '' ||
    $userbirth === '' || $usergender === '' ||
    $userphone === '' || $useremail === ''
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "모든 항목을 입력해주세요."
    ]);
    exit();
}

// 아이디 중복 확인: Prepared Statement
$check_stmt = mysqli_prepare(
    $connect,
    "SELECT id FROM info WHERE id = ?"
);

mysqli_stmt_bind_param($check_stmt, "s", $userid);
mysqli_stmt_execute($check_stmt);
mysqli_stmt_store_result($check_stmt);

if (mysqli_stmt_num_rows($check_stmt) > 0) {
    echo json_encode([
        "success" => false,
        "message" => "이미 사용 중인 아이디입니다."
    ]);
    mysqli_stmt_close($check_stmt);
    exit();
}

mysqli_stmt_close($check_stmt);

// 비밀번호 해시
$hashed_password = password_hash($userpwd, PASSWORD_DEFAULT);

// 회원가입: Prepared Statement
$stmt = mysqli_prepare(
    $connect,
    "INSERT INTO info (id, pwd, name, birth, gender, phone, email)
    VALUES (?, ?, ?, ?, ?, ?, ?)"
);

mysqli_stmt_bind_param(
    $stmt,
    "sssssss",
    $userid,
    $hashed_password,
    $username,
    $userbirth,
    $usergender,
    $userphone,
    $useremail
);

if (mysqli_stmt_execute($stmt)) {
    echo json_encode([
        "success" => true
    ]);
} else {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "회원가입 처리에 실패했습니다."
    ]);
}

mysqli_stmt_close($stmt);
mysqli_close($connect);

?>