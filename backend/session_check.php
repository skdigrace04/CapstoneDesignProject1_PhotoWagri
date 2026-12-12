<?php
session_start();

header('Content-Type: application/json; charset=UTF-8');

if (isset($_SESSION['userid'])) {
    // 캘린더 제목('OO님의 캘린더')에 쓸 이름
    $username = '';
    include './dbconn.php';
    $stmt = mysqli_prepare($connect, "SELECT name FROM info WHERE id = ?");
    mysqli_stmt_bind_param($stmt, "s", $_SESSION['userid']);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_bind_result($stmt, $username);
    mysqli_stmt_fetch($stmt);
    mysqli_stmt_close($stmt);

    echo json_encode([
        "loggedIn" => true,
        "userid" => $_SESSION['userid'],
        "username" => $username ?? ''
    ]);
} else {
    echo json_encode([
        "loggedIn" => false
    ]);
}
?>