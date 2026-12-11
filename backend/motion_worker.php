<?php
// 모션 GIF 1개를 만드는 백그라운드 작업 (명령줄 전용)
// 사용: php backend/motion_worker.php <record_id> <motion>
//   motion: hi | jump | sit | walk
// 보통은 motion_generator.php 의 startMotionWorkers() 가 자동으로 실행한다.
// 결과: photo_wagri_storage/motions/<record_id>/<motion>_xxxx.gif 저장 + character_motions 테이블 갱신

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

set_time_limit(0);
date_default_timezone_set('Asia/Seoul');

require_once __DIR__ . '/dbconn.php';
require_once __DIR__ . '/motion_generator.php';

$recordId = (int) ($argv[1] ?? 0);
$motion = (string) ($argv[2] ?? '');
$tag = "record {$recordId} {$motion}"; // 시각은 motionLog() 가 줄마다 붙임

function finishMotion($connect, int $recordId, string $motion, string $status, ?string $path, ?string $error): void {
    $stmt = mysqli_prepare(
        $connect,
        "INSERT INTO character_motions (record_id, motion, status, gif_path, error) VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), gif_path = VALUES(gif_path), error = VALUES(error)"
    );
    mysqli_stmt_bind_param($stmt, 'issss', $recordId, $motion, $status, $path, $error);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_close($stmt);
}

if ($recordId <= 0 || !isset(MOTIONS[$motion])) {
    motionLog("{$tag} 사용법: php motion_worker.php <record_id> <hi|jump|sit|walk>");
    exit(1);
}

try {
    $apiKey = getenv('OPENAI_API_KEY');
    if (!$apiKey) {
        throw new RuntimeException('OPENAI_API_KEY 환경변수가 없습니다.');
    }

    // 캐릭터 이미지
    $stmt = mysqli_prepare($connect, 'SELECT character_image FROM character_records WHERE record_id = ?');
    mysqli_stmt_bind_param($stmt, 'i', $recordId);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_bind_result($stmt, $characterImage);
    $found = mysqli_stmt_fetch($stmt);
    mysqli_stmt_close($stmt);
    if (!$found) {
        throw new RuntimeException('캐릭터 기록이 없습니다.');
    }
    $characterPng = @file_get_contents(motionStorageRoot() . '/' . $characterImage);
    if ($characterPng === false) {
        throw new RuntimeException('캐릭터 이미지 파일이 없습니다: ' . $characterImage);
    }

    motionLog("{$tag} 시작");
    $started = microtime(true);
    $gif = requestMotionGif($apiKey, $characterPng, $motion);

    // 저장 (파일 이름에 무작위 값 → 다시 만들어도 브라우저 캐시와 겹치지 않음)
    $dir = motionStorageRoot() . "/motions/{$recordId}";
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) {
        throw new RuntimeException('모션 저장 폴더를 만들 수 없습니다.');
    }
    $relPath = "motions/{$recordId}/{$motion}_" . bin2hex(random_bytes(4)) . '.gif';
    if (file_put_contents(motionStorageRoot() . '/' . $relPath, $gif) === false) {
        throw new RuntimeException('GIF 를 저장하지 못했습니다.');
    }

    // 예전에 만든 같은 모션 파일은 정리
    foreach (glob($dir . "/{$motion}_*.gif") as $old) {
        if (basename($old) !== basename($relPath)) {
            @unlink($old);
        }
    }

    finishMotion($connect, $recordId, $motion, 'done', $relPath, null);
    motionLog(sprintf('%s 완료 (%.0f초, %d KB) → %s', $tag, microtime(true) - $started, strlen($gif) / 1024, $relPath));
} catch (Throwable $e) {
    $message = cutChars($e->getMessage(), 250);
    finishMotion($connect, $recordId, $motion, 'failed', null, $message);
    motionLog("{$tag} 실패: {$message}");
    exit(1);
}

// mbstring 없이 글자 수 자르기
function cutChars(string $text, int $max): string {
    preg_match_all('/./us', $text, $m);
    return implode('', array_slice($m[0], 0, $max));
}
