<?php
// photo_wagri_storage 안의 이미지(캐릭터·원본 사진)를 내려준다.
// 저장소가 backend 폴더 밖에 있어서 브라우저가 직접 열 수 없으므로 이 파일을 거친다.
// 본인 기록에 연결된 파일만 볼 수 있다.
// GET /storage_image.php?path=characters/xxxx.png

session_start();
require_once __DIR__ . '/dbconn.php';

function fail(int $status): void {
    http_response_code($status);
    exit;
}

if (!isset($_SESSION['userid'])) {
    fail(401);
}

$path = $_GET['path'] ?? '';

// 형식 검사: characters/<파일>, originals/<폴더>/<파일>, motions/<번호>/<파일>.gif 만 허용
if (!preg_match('#^(characters/[A-Za-z0-9_-]+|originals/[A-Za-z0-9_-]+/[A-Za-z0-9_-]+)\.(png|jpg|jpeg|webp|gif)$#', $path)
    && !preg_match('#^motions/[0-9]+/[A-Za-z0-9_-]+\.gif$#', $path)) {
    fail(400);
}

// 본인 기록의 파일인지 확인
$stmt = mysqli_prepare(
    $connect,
    'SELECT 1 FROM character_records r
     LEFT JOIN character_photos p ON p.record_id = r.record_id
     LEFT JOIN character_motions m ON m.record_id = r.record_id
     WHERE r.userid = ? AND (r.character_image = ? OR p.photo_path = ? OR m.gif_path = ?)
     LIMIT 1'
);
mysqli_stmt_bind_param($stmt, 'ssss', $_SESSION['userid'], $path, $path, $path);
mysqli_stmt_execute($stmt);
mysqli_stmt_store_result($stmt);
$owned = mysqli_stmt_num_rows($stmt) > 0;
mysqli_stmt_close($stmt);
mysqli_close($connect);

if (!$owned) {
    fail(404);
}

$storageRoot = realpath(dirname(__DIR__) . '/photo_wagri_storage');
$file = realpath($storageRoot . '/' . $path);

if ($file === false || !str_starts_with($file, $storageRoot . DIRECTORY_SEPARATOR) || !is_file($file)) {
    fail(404);
}

$mime = (new finfo(FILEINFO_MIME_TYPE))->file($file);
if (!in_array($mime, ['image/png', 'image/jpeg', 'image/webp', 'image/gif'], true)) {
    fail(415);
}

// 파일 이름이 무작위라 내용이 바뀌지 않으므로 오래 캐시 (로그인 사용자 브라우저에만)
header('Content-Type: ' . $mime);
header('Content-Length: ' . filesize($file));
header('Cache-Control: private, max-age=31536000, immutable');
readfile($file);
