<?php
// 로그인한 사용자의 캐릭터 기록 목록 (도감·캘린더용)
// GET /characters.php → { success, characters: [ {id, image, name, nameEn, description, personality, keywords, rarity, note, date, photos[]} ] }

session_start();
require_once __DIR__ . '/dbconn.php';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');

if (!isset($_SESSION['userid'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => '로그인이 필요합니다.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$userid = $_SESSION['userid'];

// 저장소 파일은 storage_image.php 를 거쳐서 본인 것만 볼 수 있다
function storageUrl(string $path): string {
    return '/storage_image.php?path=' . rawurlencode($path);
}

$stmt = mysqli_prepare(
    $connect,
    'SELECT record_id, character_image, name, name_en, description, personality, keywords, rarity, note, record_date
     FROM character_records WHERE userid = ? ORDER BY record_date ASC, record_id ASC'
);
mysqli_stmt_bind_param($stmt, 's', $userid);
mysqli_stmt_execute($stmt);
$result = mysqli_stmt_get_result($stmt);

$characters = [];
while ($row = mysqli_fetch_assoc($result)) {
    $id = (int) $row['record_id'];
    $characters[$id] = [
        'id' => $id,
        'image' => storageUrl($row['character_image']),
        'name' => $row['name'] ?? '챠카몬',
        'nameEn' => $row['name_en'] ?? '',
        'description' => $row['description'] ?? '',
        'personality' => $row['personality'] ?? '',
        'keywords' => json_decode($row['keywords'] ?? '[]', true) ?: [],
        'rarity' => (int) $row['rarity'],
        'note' => $row['note'] ?? '',
        'date' => $row['record_date'],
        'photos' => [],
        // 모션: { hi: { status: running|done|failed, url }, ... } — 아직 시작 안 한 모션은 없음
        'motions' => (object) [],
    ];
}
mysqli_stmt_close($stmt);

// 기록 사진
$photoStmt = mysqli_prepare(
    $connect,
    'SELECT p.record_id, p.photo_path FROM character_photos p
     JOIN character_records r ON r.record_id = p.record_id
     WHERE r.userid = ? ORDER BY p.photo_id ASC'
);
mysqli_stmt_bind_param($photoStmt, 's', $userid);
mysqli_stmt_execute($photoStmt);
$photoResult = mysqli_stmt_get_result($photoStmt);

while ($row = mysqli_fetch_assoc($photoResult)) {
    $id = (int) $row['record_id'];
    if (isset($characters[$id])) {
        $characters[$id]['photos'][] = storageUrl($row['photo_path']);
    }
}
mysqli_stmt_close($photoStmt);

// 모션
$motionStmt = mysqli_prepare(
    $connect,
    'SELECT m.record_id, m.motion, m.status, m.gif_path FROM character_motions m
     JOIN character_records r ON r.record_id = m.record_id
     WHERE r.userid = ?'
);
mysqli_stmt_bind_param($motionStmt, 's', $userid);
mysqli_stmt_execute($motionStmt);
$motionResult = mysqli_stmt_get_result($motionStmt);

while ($row = mysqli_fetch_assoc($motionResult)) {
    $id = (int) $row['record_id'];
    if (isset($characters[$id])) {
        $characters[$id]['motions']->{$row['motion']} = [
            'status' => $row['status'],
            'url' => $row['status'] === 'done' && $row['gif_path'] ? storageUrl($row['gif_path']) : null,
        ];
    }
}
mysqli_stmt_close($motionStmt);
mysqli_close($connect);

echo json_encode(['success' => true, 'characters' => array_values($characters)], JSON_UNESCAPED_UNICODE);
