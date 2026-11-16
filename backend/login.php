<?php

session_start();
include './dbconn.php';

header('Content-Type: application/json; charset=UTF-8');

$id = $_POST['user_id'] ?? '';
$pwd = $_POST['user_password'] ?? '';

if ($id === '' || $pwd === '') {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "아이디와 비밀번호를 입력해주세요."
    ]);
    exit();
}

// Prepared Statement로 아이디 조회
$stmt = mysqli_prepare(
    $connect,
    "SELECT pwd FROM info WHERE id = ?"
);

mysqli_stmt_bind_param($stmt, "s", $id);
mysqli_stmt_execute($stmt);
mysqli_stmt_bind_result($stmt, $hashed_password);

$found = mysqli_stmt_fetch($stmt);
mysqli_stmt_close($stmt);

if ($found && password_verify($pwd, $hashed_password)) {
    session_regenerate_id(true);
    $_SESSION['userid'] = $id;

    echo json_encode([
        "success" => true
    ]);
} else {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "아이디 또는 비밀번호가 올바르지 않습니다."
    ]);
}

mysqli_close($connect);

?>