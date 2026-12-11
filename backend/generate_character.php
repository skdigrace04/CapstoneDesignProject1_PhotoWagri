<?php

// PHP 오류를 브라우저에 그대로 보내지 않음 (오류 내용에 API 키 일부가 찍힐 수 있음) → 서버 로그에만 기록
ini_set('display_errors', '0');
ini_set('log_errors', '1');
register_shutdown_function(function () {
    $error = error_get_last();
    if ($error && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=UTF-8');
        }
        echo json_encode([
            'success' => false,
            'message' => '서버 오류가 발생했습니다. 서버 로그를 확인해주세요.'
        ], JSON_UNESCAPED_UNICODE);
    }
});

set_time_limit(300);

session_start();

require_once __DIR__ . '/dbconn.php';
require_once __DIR__ . '/character_info.php';
require_once __DIR__ . '/motion_generator.php';

header('Content-Type: application/json; charset=UTF-8');

// 한국 시간 기준
date_default_timezone_set('Asia/Seoul');

// 응답 반환
function respond($status, $data) {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// Multipart 데이터에 일반 필드 또는 파일 추가
function addMultipartField(&$body, $boundary, $name, $value, $filename = null, $mimeType = null) {
    $body .= "--{$boundary}\r\n";
    $body .= 'Content-Disposition: form-data; name="' . $name . '"';

    if ($filename !== null) {
        $filename = str_replace(['"', "\r", "\n"], '_', $filename);
        $body .= '; filename="' . $filename . '"';
    }

    $body .= "\r\n";

    if ($mimeType !== null) {
        $body .= "Content-Type: {$mimeType}\r\n";
    }

    $body .= "\r\n";
    $body .= $value . "\r\n";
}

// 로그인 확인
if (!isset($_SESSION['userid'])) {
    respond(401, [
        'success' => false,
        'message' => '로그인이 필요합니다.'
    ]);
}

// 기록 날짜 확인
$recordDate = $_POST['record_date'] ?? '';

$dateObject = DateTime::createFromFormat('!Y-m-d', $recordDate);

if (
    !$dateObject ||
    $dateObject->format('Y-m-d') !== $recordDate ||
    $recordDate > date('Y-m-d')
) {
    respond(400, [
        'success' => false,
        'message' => '올바른 날짜를 선택해주세요. 미래 날짜에는 기록할 수 없습니다.'
    ]);
}

// 하루 1개: 이미 기록한 날짜면 AI 호출 전에 막는다 (비용 낭비 방지)
$dupStmt = mysqli_prepare($connect, 'SELECT 1 FROM character_records WHERE userid = ? AND record_date = ?');
mysqli_stmt_bind_param($dupStmt, 'ss', $_SESSION['userid'], $recordDate);
mysqli_stmt_execute($dupStmt);
mysqli_stmt_store_result($dupStmt);
$alreadyRecorded = mysqli_stmt_num_rows($dupStmt) > 0;
mysqli_stmt_close($dupStmt);

if ($alreadyRecorded) {
    respond(409, [
        'success' => false,
        'message' => '이 날짜에는 이미 캐릭터가 있어요. 하루에 하나만 만들 수 있어요.'
    ]);
}

// API 키 확인
$apiKey = getenv('OPENAI_API_KEY');

if (!$apiKey) {
    respond(500, [
        'success' => false,
        'message' => '서버 API 키가 설정되지 않았습니다.'
    ]);
}

// cURL 확장 확인
if (!function_exists('curl_init')) {
    respond(500, [
        'success' => false,
        'message' => 'PHP cURL 확장이 활성화되지 않았습니다.'
    ]);
}

// 사용자 사진 확인
if (!isset($_FILES['image'])) {
    respond(400, [
        'success' => false,
        'message' => 'image 항목이 전달되지 않았습니다.',
        'files' => array_keys($_FILES)
    ]);
}

// 사용자 사진 배열 통일
$uploadedFiles = $_FILES['image'];

if (!is_array($uploadedFiles['tmp_name'])) {
    foreach ($uploadedFiles as $key => $value) {
        $uploadedFiles[$key] = [$value];
    }
}

$imageCount = count($uploadedFiles['tmp_name']);

// 사진 개수 확인
if ($imageCount < 1 || $imageCount > 3) {
    respond(400, [
        'success' => false,
        'message' => '사진은 1장부터 3장까지 업로드할 수 있습니다.'
    ]);
}

$allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
];

// 사용자 사진 검증
$userImages = [];

foreach ($uploadedFiles['tmp_name'] as $index => $tmpName) {

    if ($uploadedFiles['error'][$index] !== UPLOAD_ERR_OK) {
        respond(400, [
            'success' => false,
            'message' => '사진 업로드 오류 코드: ' . $uploadedFiles['error'][$index]
        ]);
    }

    if (!is_uploaded_file($tmpName)) {
        respond(400, [
            'success' => false,
            'message' => '올바른 업로드 파일이 아닙니다.'
        ]);
    }

    if ($uploadedFiles['size'][$index] > 10 * 1024 * 1024) {
        respond(400, [
            'success' => false,
            'message' => '사진은 10MB 이하로 올려주세요.'
        ]);
    }

    // 이미지 형식 확인
    $imageInfo = getimagesize($tmpName);
    $mimeType = $imageInfo['mime'] ?? '';

    if (!$imageInfo || !in_array($mimeType, $allowedTypes, true)) {
        respond(400, [
            'success' => false,
            'message' => 'JPG, PNG, WEBP 사진만 가능합니다.'
        ]);
    }

    $fileContent = file_get_contents($tmpName);

    if ($fileContent === false) {
        respond(400, [
            'success' => false,
            'message' => '업로드한 사진을 읽을 수 없습니다.'
        ]);
    }

    $userImages[] = [
        'content' => $fileContent,
        'mime_type' => $mimeType,
        'name' => basename($uploadedFiles['name'][$index])
    ];
}

// 레퍼런스 이미지 경로
$referenceImages = [
    __DIR__ . '/references/character_base.png',
    __DIR__ . '/references/character_face.png',
    __DIR__ . '/references/character_style.png'
];

// 레퍼런스 이미지 확인
$referenceData = [];

foreach ($referenceImages as $reference) {

    if (!is_file($reference) || !is_readable($reference)) {
        error_log('Reference image not found: ' . $reference);

        respond(500, [
            'success' => false,
            'message' => '캐릭터 레퍼런스 이미지를 찾을 수 없습니다.'
        ]);
    }

    $imageInfo = getimagesize($reference);
    $referenceMime = $imageInfo['mime'] ?? '';

    if (!$imageInfo || !in_array($referenceMime, $allowedTypes, true)) {
        respond(500, [
            'success' => false,
            'message' => '레퍼런스 이미지는 JPG, PNG, WEBP 형식이어야 합니다.'
        ]);
    }

    $fileContent = file_get_contents($reference);

    if ($fileContent === false) {
        respond(500, [
            'success' => false,
            'message' => '레퍼런스 이미지를 읽을 수 없습니다.'
        ]);
    }

    $referenceData[] = [
        'content' => $fileContent,
        'mime_type' => $referenceMime,
        'name' => basename($reference)
    ];
}

// 사용자 메모
// 오늘의 한마디: 저장은 500자까지
$note = trim($_POST['note'] ?? '');
preg_match_all('/./us', $note, $noteChars);
$note = implode('', array_slice($noteChars[0], 0, 500));

// 기존 프롬프트 유지
$prompt = "Transform the subject of the user-provided photo(s) into exactly one cute, collectible fantasy creature character for a cozy collection game.

Create an original, charming **2D graphic-style character illustration** with soft, clean shapes, expressive eyes, a simple silhouette, and a clearly defined outline.

The character must look like a polished 2D game illustration, NOT a 3D toy, figurine, or realistic 3D-rendered object.

### 1. Reference Image Instructions

Each reference image has a specific role. Follow these roles carefully.

- **Images 1 and 2 – Character Design References:**
  Use these images as the primary references for the character's design rules. They define the body proportions, head-to-body ratio, limb lengths, facial structure, and overall silhouette.

- **Image 3 – Art Style Reference:**
  Use this image as the primary visual style reference. Follow its 2D illustration style, line art, outline thickness, color palette, shading, shapes, and overall artistic direction.

- **Images 4, 5, and 6 – User Input Photos:**
  Use these images as inspiration for the new character's unique appearance and features. Extract distinctive visual elements such as colors, patterns, shapes, and recognizable characteristics from the photos.

Images 4, 5, and 6 may not all be provided. Use whichever user input photos are available.

### 2. Character Design Consistency

- Strictly follow the character design rules established by images 1 and 2.
- Maintain consistent body proportions, head-to-body ratio, limb lengths, and overall silhouette.
- Keep facial features, including the eyes, nose, and mouth, consistent in their size, shape, and placement.
- Follow the 2D graphic illustration style of image 3 consistently across all generated characters.
- Preserve the established illustration style, line art, outline thickness, color treatment, and visual design language.
- Use clean, simple shapes and clearly defined color areas.
- Use flat colors with subtle, minimal shading to add visual depth without creating a 3D appearance.
- Do not independently reinterpret, exaggerate, or alter the established character proportions or art style.
- Unique features inspired by the user input photos may be incorporated, but they must fit naturally within the established design rules.
- Character design consistency and the established 2D art style must always take priority over the appearance of the user input photos.

### 3. 2D Illustration Style

- Create a distinctly 2D illustrated character, similar to a polished character illustration from a cozy collection game.
- Use flat colors, smooth color transitions where appropriate, and simple graphic shading.
- Avoid realistic lighting, volumetric shadows, complex surface textures, and photographic details.
- Do not use 3D modeling, 3D rendering, sculpted forms, plastic materials, glossy surfaces, or realistic depth effects.
- Avoid the appearance of a 3D toy, stuffed animal, figurine, or physical object.
- Keep the character visually simple, charming, and easy to recognize.
- Maintain a consistent visual style that allows multiple characters to look like they belong to the same game.

### 4. Outline and Line Art Style

- Add a clearly visible outline around the entire character.
- Use a consistent dark-colored outline that complements the character's color palette.
- The outline should be moderately thick, smooth, and slightly rounded, matching the 2D art style of image 3.
- Maintain consistent outline thickness throughout the character.
- Ensure the outer silhouette is clearly separated from the transparent background.
- Use clean and well-defined edges for the body, limbs, ears, and other distinctive features.
- Keep facial details, including the eyes, nose, and mouth, clearly defined.
- Avoid sketchy, rough, thin, uneven, or excessively decorative lines.
- The outline should follow the character's silhouette naturally without making the character look overly bold or heavy.

### 5. Generation Requirements

- Create exactly one original fantasy creature character.
- Use the user input photos as inspiration, not as images to reproduce directly.
- Do not create multiple characters, duplicates, or additional creatures.
- Show the entire character clearly without cropping any part of its body.
- Keep the character centered and fully visible.
- Ensure the character has a simple, clear, and recognizable silhouette.
- Keep a simple, clean composition with no distracting elements.
- Do not include text, logos, watermarks, props, or unnecessary background elements.
- Generate the character with a transparent background (PNG with alpha channel).
- Do not add a solid color, gradient, or scene background.
- Ensure the character's edges and outlines are clean and fully separated from the background.
- Preserve the 2D illustration appearance even when rendering subtle shading or highlights.

### Priority Rule

Character design consistency and the established 2D illustration style must take priority over the appearance of the user input photos.

Images 1 and 2 define the character's design and proportions. Image 3 defines the 2D art style, including outlines, colors, and shading. Images 4, 5, and 6 provide inspiration for unique character features only.

The final result must look like a cohesive 2D game character illustration with a clean, consistent outline, rather than a 3D-rendered character.";

// 오늘의 한마디(글)는 저장만 하고 캐릭터 생성에는 참고하지 않음 (사진만으로 생성)

// Multipart 데이터 생성
$boundary = '--------------------------' . bin2hex(random_bytes(16));
$body = '';

// 레퍼런스 이미지 3장 추가
foreach ($referenceData as $reference) {
    addMultipartField(
        $body,
        $boundary,
        'image[]',
        $reference['content'],
        $reference['name'],
        $reference['mime_type']
    );
}

// 사용자 사진 1~3장 추가
foreach ($userImages as $userImage) {
    addMultipartField(
        $body,
        $boundary,
        'image[]',
        $userImage['content'],
        $userImage['name'],
        $userImage['mime_type']
    );
}

// 이미지 생성 설정 (캐릭터 원본은 정지 PNG. 움직이는 GIF 설정은 모션 생성에서 사용)
$fields = [
    'model' => 'gpt-image-2.6-sunburst',
    'prompt' => $prompt,
    'n' => '1',
    'size' => '1024x1024',
    'quality' => 'medium',
    'output_format' => 'png',
    'background' => 'transparent'
];

foreach ($fields as $name => $value) {
    addMultipartField($body, $boundary, $name, $value);
}

// Multipart 종료
$body .= "--{$boundary}--\r\n";

// OpenAI API 연결
$ch = curl_init('https://api.openai.com/v1/images/edits');

if ($ch === false) {
    respond(500, [
        'success' => false,
        'message' => 'cURL 연결을 시작하지 못했습니다.'
    ]);
}

// API 요청
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $body,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . $apiKey,
        'Content-Type: multipart/form-data; boundary=' . $boundary
    ],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 20,
    CURLOPT_TIMEOUT => 180
]);

$response = curl_exec($ch);
$curlError = curl_error($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);

// 연결 오류 확인
if ($response === false) {
    error_log('OpenAI request failed: ' . $curlError);

    respond(502, [
        'success' => false,
        'message' => 'AI 서버 연결 실패: ' . $curlError
    ]);
}

// 응답 JSON 변환
$result = json_decode($response, true);

// API 오류 확인
if ($status < 200 || $status >= 300) {
    error_log('OpenAI API error: ' . $response);

    respond(502, [
        'success' => false,
        'message' => '이미지 생성에 실패했습니다. API 응답을 확인해주세요.',
        'api_status' => $status,
        'api_error' => $result['error']['message'] ?? '알 수 없는 API 오류'
    ]);
}

// 생성 이미지 확인
$generatedImage = $result['data'][0]['b64_json'] ?? null;

if (!$generatedImage) {
    respond(502, [
        'success' => false,
        'message' => '생성된 이미지를 받지 못했습니다.'
    ]);
}

// 생성 이미지 Base64 디코딩
$characterData = base64_decode($generatedImage, true);

if ($characterData === false) {
    respond(500, [
        'success' => false,
        'message' => '생성된 이미지를 저장할 수 없습니다.'
    ]);
}

// 도감용 캐릭터 정보 (이름·소개 등은 AI, 희귀도는 확률). AI 실패 시 기본값으로 계속 진행
$info = generateCharacterInfo($apiKey, $characterData); // 글은 참고하지 않음
$rarity = pickRarity();
$keywordsJson = json_encode($info['keywords'], JSON_UNESCAPED_UNICODE);

// 저장 폴더 설정
// backend 폴더 바깥의 프로젝트 루트에 저장
$storageRoot = dirname(__DIR__) . '/photo_wagri_storage';

$characterFolder = $storageRoot . '/characters';
$originalFolder = $storageRoot . '/originals';

// 폴더가 없으면 생성
foreach ([$characterFolder, $originalFolder] as $folder) {
    if (!is_dir($folder)) {
        if (!mkdir($folder, 0755, true)) {
            respond(500, [
                'success' => false,
                'message' => '이미지 저장 폴더를 만들 수 없습니다.'
            ]);
        }
    }
}

// 생성 캐릭터 파일 경로
$characterFileName = bin2hex(random_bytes(16)) . '.png';
$characterFilePath = $characterFolder . '/' . $characterFileName;

// 캐릭터 이미지 저장
if (file_put_contents($characterFilePath, $characterData) === false) {
    respond(500, [
        'success' => false,
        'message' => '캐릭터 이미지를 저장하지 못했습니다.'
    ]);
}

// DB에 저장할 캐릭터 상대 경로
$characterDbPath = 'characters/' . $characterFileName;

// 원본 사진 저장 경로
$originalPaths = [];
$createdFiles = [$characterFilePath];

// 기록별 원본 사진 폴더 생성
$recordFolderName = bin2hex(random_bytes(16));
$recordOriginalFolder = $originalFolder . '/' . $recordFolderName;

if (!mkdir($recordOriginalFolder, 0755, true)) {
    unlink($characterFilePath);

    respond(500, [
        'success' => false,
        'message' => '원본 사진 저장 폴더를 만들 수 없습니다.'
    ]);
}

// 원본 사진 저장
foreach ($userImages as $index => $userImage) {

    $extension = match ($userImage['mime_type']) {
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp'
    };

    $photoName = 'photo_' . ($index + 1) . '.' . $extension;
    $photoPath = $recordOriginalFolder . '/' . $photoName;

    if (file_put_contents($photoPath, $userImage['content']) === false) {

        foreach ($createdFiles as $file) {
            if (is_file($file)) {
                unlink($file);
            }
        }

        respond(500, [
            'success' => false,
            'message' => '원본 사진을 저장하지 못했습니다.'
        ]);
    }

    $createdFiles[] = $photoPath;

    $originalPaths[] = [
        'path' => 'originals/' . $recordFolderName . '/' . $photoName
    ];
}

// DB 저장
try {

    mysqli_begin_transaction($connect);

    // 캐릭터 기록 저장
    $userid = $_SESSION['userid'];

    $sql = "INSERT INTO character_records
            (userid, character_image, name, name_en, description, personality, keywords, rarity, note, record_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    $stmt = mysqli_prepare($connect, $sql);

    if (!$stmt) {
        throw new Exception(mysqli_error($connect));
    }

    mysqli_stmt_bind_param(
        $stmt,
        'sssssssiss',
        $userid,
        $characterDbPath,
        $info['name'],
        $info['name_en'],
        $info['description'],
        $info['personality'],
        $keywordsJson,
        $rarity,
        $note,
        $recordDate
    );

    mysqli_stmt_execute($stmt);

    $recordId = mysqli_insert_id($connect);

    mysqli_stmt_close($stmt);

    // 원본 사진 경로 저장
    $photoSql = "INSERT INTO character_photos
                (record_id, photo_path)
                VALUES (?, ?)";

    $photoStmt = mysqli_prepare($connect, $photoSql);

    if (!$photoStmt) {
        throw new Exception(mysqli_error($connect));
    }

    foreach ($originalPaths as $photo) {

        $photoPath = $photo['path'];

        mysqli_stmt_bind_param(
            $photoStmt,
            'is',
            $recordId,
            $photoPath
        );

        mysqli_stmt_execute($photoStmt);
    }

    mysqli_stmt_close($photoStmt);

    mysqli_commit($connect);

} catch (Throwable $e) {

    mysqli_rollback($connect);

    // DB 저장 실패 시 이미지 파일 정리
    foreach ($createdFiles as $file) {
        if (is_file($file)) {
            unlink($file);
        }
    }

    error_log('Character save failed: ' . $e->getMessage());

    // 같은 날짜에 동시에 두 번 요청한 경우 (uniq_user_date 위반)
    if ($e instanceof mysqli_sql_exception && $e->getCode() === 1062) {
        respond(409, [
            'success' => false,
            'message' => '이 날짜에는 이미 캐릭터가 있어요. 하루에 하나만 만들 수 있어요.'
        ]);
    }

    respond(500, [
        'success' => false,
        'message' => '캐릭터 저장 실패: ' . $e->getMessage()
    ]);
}

// 모션 4개(hi, jump, sit, walk) 만들기를 백그라운드로 시작 (기다리지 않음, 실패해도 캐릭터 생성은 성공)
try {
    queueMissingMotions($connect, $recordId);
} catch (Throwable $e) {
    error_log('Motion start failed: ' . $e->getMessage());
}

// 생성 결과 반환
respond(200, [
    'success' => true,
    'image' => $generatedImage,
    'format' => 'png',
    'record_id' => $recordId,
    'character' => [
        'id' => $recordId,
        'name' => $info['name'],
        'nameEn' => $info['name_en'],
        'description' => $info['description'],
        'personality' => $info['personality'],
        'keywords' => $info['keywords'],
        'rarity' => $rarity,
        'date' => $recordDate,
    ]
]);

?>