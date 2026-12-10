<?php
// 캐릭터 모션(GIF) 생성
// - 캐릭터 PNG + 모션 스프라이트 시트(4칸 × 2줄 = 8장면) + 기준 마네킹을 넣고,
//   gpt-image-2.6 으로 같은 동작을 하는 8장면 투명 GIF 를 만든다.
// - 가장 중요한 건 캐릭터 모습 유지. 시트에서는 움직임(타이밍·방향)만 가져오고 마네킹의 등신·팔다리 길이는 가져오지 않음
// - 한 개 만드는 데 1분 안팎 걸리므로 웹 요청 안에서 돌리지 않고, startMotionWorkers() 로
//   백그라운드 프로세스(motion_worker.php)를 띄워서 만든다. (php -S 서버는 요청을 한 번에 하나만 처리함)

const MOTION_IMAGE_MODEL = 'gpt-image-2.6-sunburst';
const MOTION_FRAME_COUNT = 8;
const MOTION_FRAME_MS = 200;

// 모션 종류
// - action: 어떤 동작인지 (몸 구조를 전제하지 않게)
// - adapt : 팔이 안 보이거나 다리가 아주 짧은 캐릭터(2등신 등)는 이렇게 표현
const MOTIONS = [
    'hi' => [
        'sheet' => 'motion_hi.png',
        'action' => 'waving hello: a friendly greeting that rises, sways side to side a few times, then settles back to the starting pose',
        'adapt' => 'if the character has visible arms or paws, wave one of them using its own short length; if it has no visible arms, greet by tilting the whole body side to side with a small bounce instead of adding an arm',
    ],
    'jump' => [
        'sheet' => 'motion_jump.png',
        'action' => 'a small happy jump: a slight crouch, a hop up into the air, then a soft landing back to the starting pose',
        'adapt' => 'show the crouch and landing by squashing the whole body a little and the jump by stretching it a little and lifting it off the ground; keep the feet as short as they are',
    ],
    'sit' => [
        'sheet' => 'motion_sit.png',
        'action' => 'sitting down: the body lowers step by step until it rests on the ground in a seated pose',
        'adapt' => 'if the legs are very short, simply lower and slightly flatten the body onto the ground with the tiny feet poking forward; do not grow longer legs to fold them',
    ],
    'walk' => [
        'sheet' => 'motion_walk.png',
        'action' => 'walking in place: alternating little steps while the body rocks gently, staying in the same spot',
        'adapt' => 'move only the feet the character already has with tiny waddling steps and rock the whole body left and right; do not add or lengthen legs or arms',
    ],
];

// 모션 저장 위치 (photo_wagri_storage/motions/<record_id>/)
function motionStorageRoot(): string {
    return dirname(__DIR__) . '/photo_wagri_storage';
}

// 작업 로그 한 줄 남기기 (여러 작업이 동시에 써도 섞이지 않게 잠금). 명령줄에서 직접 실행하면 화면에도 출력
function motionLog(string $line): void {
    $dir = motionStorageRoot() . '/motions';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $line = '[' . date('Y-m-d H:i:s') . '] ' . $line;
    @file_put_contents($dir . '/worker.log', $line . "\n", FILE_APPEND | LOCK_EX);
    if (PHP_SAPI === 'cli' && stream_isatty(STDOUT)) {
        echo $line, "\n";
    }
}

function buildMotionPrompt(string $motionKey): string {
    $action = MOTIONS[$motionKey]['action'];
    $adapt = MOTIONS[$motionKey]['adapt'];
    $frames = MOTION_FRAME_COUNT;

    return "Create a short {$frames}-frame animation of the character in Image 1. The motion is: {$action}.

### Priority Rule (most important)
Preserving the exact appearance of the character in Image 1 is more important than matching the reference motion.
If following the reference would change the character's body shape, proportions, or design, change the motion instead and keep the character unchanged.

### Reference Images
- **Image 1 – Target character:** the character to animate. This is the only source for how the character looks.
- **Image 2 – Motion reference:** a gray mannequin performing the motion in {$frames} frames (top row frames 1–4, then bottom row frames 5–8, each read left to right). Use it ONLY for the timing and direction of the movement in each frame.
- **Image 3 – Mannequin at rest:** the same mannequin standing still. It shows that the mannequin has a different body type from the target character.

### What must NOT come from the mannequin
- The mannequin has a different body type: a different head-to-body ratio, longer arms and legs, a different face shape and different eye positions.
- Do NOT copy the mannequin's head-to-body ratio, limb length, body shape, face shape, eye size or eye position, or its gray colors.
- Never add, lengthen, or reveal arms, legs, hands or feet that are not visible in Image 1. Use only the body parts the character already has, at their original size.
- How to adapt the motion for this character: {$adapt}.

### Character Consistency
- Every frame must look like Image 1 redrawn in a slightly different pose, not like a new character.
- Keep the same silhouette, head shape and size, body shape and size, and head-to-body ratio in every frame.
- Keep the same face: the same eyes with the same size, shape, spacing and position, the same blush and the same expression. Do not add a mouth or nose if Image 1 has none.
- Keep the same ears, head decoration, outfit, colors, patterns, accessories and tail.
- Keep the same 2D illustration style, flat colors, subtle shading, and the same dark outline with the same thickness.
- Do not add new details, objects, effects, motion lines or text.

### Animation Requirements
- Output an animated GIF with exactly {$frames} frames.
- Frame 1 should match Image 1 as closely as possible. The motion then follows the timing of Image 2.
- Keep the same canvas framing and the same character scale in every frame. No camera movement and no zoom.
- Keep the character centered and fully visible in every frame. Do not crop any part of the body.
- Keep the feet on the same ground line, except when the motion itself lifts the character into the air.
- Exactly one character per frame. Do not show a sprite sheet, a grid, or several poses in one frame.

### Background
- Transparent background in every frame. No solid color, gradient, floor, ground shadow, or scene.
- The character's edges and outline must be cleanly separated from the transparent background.";
}

// Multipart 필드 추가 (generate_character.php 와 같은 방식)
function motionMultipartField(string &$body, string $boundary, string $name, string $value, ?string $filename = null, ?string $mimeType = null): void {
    $body .= "--{$boundary}\r\n";
    $body .= 'Content-Disposition: form-data; name="' . $name . '"';
    if ($filename !== null) {
        $body .= '; filename="' . str_replace(['"', "\r", "\n"], '_', $filename) . '"';
    }
    $body .= "\r\n";
    if ($mimeType !== null) {
        $body .= "Content-Type: {$mimeType}\r\n";
    }
    $body .= "\r\n" . $value . "\r\n";
}

/**
 * 모션 GIF 1개를 만들어 GIF 바이너리를 돌려준다. 실패하면 RuntimeException.
 */
function requestMotionGif(string $apiKey, string $characterPng, string $motionKey): string {
    if (!isset(MOTIONS[$motionKey])) {
        throw new RuntimeException("알 수 없는 모션: {$motionKey}");
    }

    $refDir = __DIR__ . '/references';
    // 순서가 프롬프트의 Image 1·2·3 과 같아야 함: 대상 캐릭터 → 모션 시트 → 마네킹
    $images = [
        ['character.png', $characterPng],
        [MOTIONS[$motionKey]['sheet'], file_get_contents($refDir . '/' . MOTIONS[$motionKey]['sheet'])],
        ['motion_character.png', file_get_contents($refDir . '/motion_character.png')],
    ];
    foreach ($images as [$name, $data]) {
        if ($data === false || $data === '') {
            throw new RuntimeException("참고 이미지를 읽을 수 없습니다: {$name}");
        }
    }

    $boundary = '--------------------------' . bin2hex(random_bytes(16));
    $body = '';
    foreach ($images as [$name, $data]) {
        motionMultipartField($body, $boundary, 'image[]', $data, $name, 'image/png');
    }

    // 요청하신 설정: gpt-image-2.6, GIF, 투명 배경, 8장면, 장면당 200ms
    $fields = [
        'model' => MOTION_IMAGE_MODEL,
        'prompt' => buildMotionPrompt($motionKey),
        'n' => '1',
        'size' => 'auto',
        'quality' => 'medium',
        'output_format' => 'gif',
        'frame_count' => (string) MOTION_FRAME_COUNT,
        'frame_duration_ms' => (string) MOTION_FRAME_MS,
        'background' => 'transparent',
    ];
    foreach ($fields as $name => $value) {
        motionMultipartField($body, $boundary, $name, $value);
    }
    $body .= "--{$boundary}--\r\n";

    $ch = curl_init('https://api.openai.com/v1/images/edits');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . $apiKey,
            'Content-Type: multipart/form-data; boundary=' . $boundary,
        ],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 20,
        CURLOPT_TIMEOUT => 600,
    ]);
    $response = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);

    if ($response === false) {
        throw new RuntimeException('AI 서버 연결 실패: ' . $curlError);
    }
    $result = json_decode($response, true);
    if ($status < 200 || $status >= 300) {
        throw new RuntimeException("API 오류 {$status}: " . ($result['error']['message'] ?? substr($response, 0, 200)));
    }
    $b64 = $result['data'][0]['b64_json'] ?? null;
    $gif = $b64 ? base64_decode($b64, true) : false;
    if ($gif === false || substr($gif, 0, 3) !== 'GIF') {
        throw new RuntimeException('GIF 를 받지 못했습니다.');
    }
    return $gif;
}

/**
 * 모션 만들기를 백그라운드로 시작한다 (모션 1개당 프로세스 1개, 동시에 진행).
 * 웹 요청은 기다리지 않고 바로 돌아온다. 결과는 character_motions 테이블에 기록된다.
 * 백그라운드 프로세스는 이 서버의 환경변수(OPENAI_API_KEY)를 그대로 물려받는다.
 */
function startMotionWorkers(int $recordId, array $motionKeys): void {
    $php = PHP_BINARY;
    // Apache 등에서 PHP_BINARY 가 php 실행 파일이 아니면 PATH 의 php 사용
    if (!$php || !preg_match('/php[\d.]*(\.exe)?$/i', basename($php))) {
        $php = 'php';
    }
    $worker = __DIR__ . '/motion_worker.php';
    // 출력은 버림: 여러 작업이 같은 파일로 출력을 돌리면 윈도우에서 파일이 잠겨 작업이 시작되지 않음.
    // 로그는 각 작업이 motionLog() 로 직접 남긴다 (photo_wagri_storage/motions/worker.log)
    $null = PHP_OS_FAMILY === 'Windows' ? 'NUL' : '/dev/null';

    foreach ($motionKeys as $motion) {
        if (!isset(MOTIONS[$motion])) {
            continue;
        }
        $args = escapeshellarg($worker) . ' ' . (int) $recordId . ' ' . escapeshellarg($motion);
        if (PHP_OS_FAMILY === 'Windows') {
            $cmd = 'start "" /B ' . escapeshellarg($php) . ' ' . $args . ' > ' . $null . ' 2>&1';
            pclose(popen($cmd, 'r'));
        } else {
            exec('nohup ' . escapeshellarg($php) . ' ' . $args . ' > ' . $null . ' 2>&1 &');
        }
    }
}

/**
 * 아직 없거나 실패한 모션만 '만드는 중'으로 표시하고 백그라운드 작업을 시작한다.
 * 이미 완료됐거나 최근 15분 안에 시작된 모션은 건너뛴다. 시작한 모션 키 목록을 돌려준다.
 */
function queueMissingMotions($connect, int $recordId, ?array $only = null): array {
    $wanted = $only ? array_values(array_intersect(array_keys(MOTIONS), $only)) : array_keys(MOTIONS);

    $stmt = mysqli_prepare($connect, 'SELECT motion, status, updated_at FROM character_motions WHERE record_id = ?');
    mysqli_stmt_bind_param($stmt, 'i', $recordId);
    mysqli_stmt_execute($stmt);
    $rows = [];
    $result = mysqli_stmt_get_result($stmt);
    while ($row = mysqli_fetch_assoc($result)) {
        $rows[$row['motion']] = $row;
    }
    mysqli_stmt_close($stmt);

    $toStart = [];
    foreach ($wanted as $motion) {
        $row = $rows[$motion] ?? null;
        if ($row && $row['status'] === 'done') {
            continue;
        }
        if ($row && $row['status'] === 'running' && strtotime($row['updated_at']) > time() - 15 * 60) {
            continue;
        }
        $toStart[] = $motion;
    }
    if (!$toStart) {
        return [];
    }

    $up = mysqli_prepare(
        $connect,
        "INSERT INTO character_motions (record_id, motion, status) VALUES (?, ?, 'running')
         ON DUPLICATE KEY UPDATE status = 'running', error = NULL, updated_at = CURRENT_TIMESTAMP"
    );
    foreach ($toStart as $motion) {
        mysqli_stmt_bind_param($up, 'is', $recordId, $motion);
        mysqli_stmt_execute($up);
    }
    mysqli_stmt_close($up);

    startMotionWorkers($recordId, $toStart);
    return $toStart;
}
