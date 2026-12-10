<?php
// 모션 만들기 시작 (이미 있는 캐릭터, 또는 실패한 모션 다시 만들기)
// POST record_id=<번호> [motion=hi|jump|sit|walk]  → 바로 돌아오고, 모션은 백그라운드에서 만들어짐
// 캐릭터를 새로 만들 때는 generate_character.php 가 자동으로 시작하므로 부를 필요 없음

ini_set('display_errors', '0');
session_start();
require_once __DIR__ . '/dbconn.php';
require_once __DIR__ . '/motion_generator.php';

header('Content-Type: application/json; charset=UTF-8');

function reply(int $status, array $data): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

if (!isset($_SESSION['userid'])) {
    reply(401, ['success' => false, 'message' => '로그인이 필요합니다.']);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    reply(405, ['success' => false, 'message' => 'POST 로 요청해주세요.']);
}
if (!getenv('OPENAI_API_KEY')) {
    reply(500, ['success' => false, 'message' => '서버 API 키가 설정되지 않았습니다.']);
}

$recordId = (int) ($_POST['record_id'] ?? 0);
$motion = $_POST['motion'] ?? null;
if ($motion !== null && !isset(MOTIONS[$motion])) {
    reply(400, ['success' => false, 'message' => '알 수 없는 모션입니다.']);
}

// 본인 캐릭터인지 확인
$stmt = mysqli_prepare($connect, 'SELECT 1 FROM character_records WHERE record_id = ? AND userid = ?');
mysqli_stmt_bind_param($stmt, 'is', $recordId, $_SESSION['userid']);
mysqli_stmt_execute($stmt);
mysqli_stmt_store_result($stmt);
$owned = mysqli_stmt_num_rows($stmt) > 0;
mysqli_stmt_close($stmt);
if (!$owned) {
    reply(404, ['success' => false, 'message' => '캐릭터를 찾을 수 없습니다.']);
}

$started = queueMissingMotions($connect, $recordId, $motion ? [$motion] : null);
reply(200, ['success' => true, 'started' => $started]);
