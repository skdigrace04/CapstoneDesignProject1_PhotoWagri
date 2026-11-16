<?php
session_start();

header('Content-Type: application/json; charset=UTF-8');

if (isset($_SESSION['userid'])) {
    echo json_encode([
        "loggedIn" => true,
        "userid" => $_SESSION['userid']
    ]);
} else {
    echo json_encode([
        "loggedIn" => false
    ]);
}
?>