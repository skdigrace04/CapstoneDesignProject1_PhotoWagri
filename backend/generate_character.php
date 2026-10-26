<?php
session_start();
header('Content-Type: application/json; charset=UTF-8');

function respond($status, $data) {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// 로그인 확인
if (!isset($_SESSION['userid'])) {
    respond(401, ['success' => false, 'message' => '로그인이 필요합니다.']);
}

// API 키는 환경 변수에서 읽기
$apiKey = getenv('OPENAI_API_KEY');

if (!$apiKey) {
    respond(500, ['success' => false, 'message' => '서버 API 키가 설정되지 않았습니다.']);
}

// 사진 확인
if (!isset($_FILES['image'])) {
    respond(400, [
        'success' => false,
        'message' => 'image 항목이 전달되지 않았습니다.',
        'files' => array_keys($_FILES)
    ]);
}

if ($_FILES['image']['error'] !== UPLOAD_ERR_OK) {
    respond(400, [
        'success' => false,
        'message' => '사진 업로드 오류 코드: ' . $_FILES['image']['error']
    ]);
}

$file = $_FILES['image'];
$allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mimeType = $finfo->file($file['tmp_name']);

if (!in_array($mimeType, $allowedTypes, true)) {
    respond(400, ['success' => false, 'message' => 'JPG, PNG, WEBP 사진만 가능합니다.']);
}

if ($file['size'] > 10 * 1024 * 1024) {
    respond(400, ['success' => false, 'message' => '사진은 10MB 이하로 올려주세요.']);
}

$note = trim($_POST['note'] ?? '');

$prompt = 'Transform the subject of the provided photo into exactly one
cute, collectible fantasy creature character for a cozy collection game.
Create an original, charming 3D toy-like character with soft textures,
expressive eyes, a simple silhouette, and a clean background.
Use the photo as inspiration. Do not create multiple characters.
Do not include text, logos, or watermarks.';

if ($note !== '') {
    $prompt .= "\nOptional inspiration from the user's note: " .
        mb_substr($note, 0, 100);
}

$image = new CURLFile(
    $file['tmp_name'],
    $mimeType,
    basename($file['name'])
);

$postFields = [
    'model' => 'gpt-image-2.5-sunburst',
    'image[]' => $image,
    'prompt' => $prompt,
    'size' => '1024x1024',
    'quality' => 'medium',
    'output_format' => 'png'
];

$ch = curl_init('https://api.openai.com/v1/images/edits');

curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $postFields,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . $apiKey
    ],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 20,
    CURLOPT_TIMEOUT => 180
]);

$response = curl_exec($ch);
$curlError = curl_error($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if ($response === false) {
    error_log('OpenAI request failed: ' . $curlError);

    respond(502, [
        'success' => false,
        'message' => 'AI 서버 연결 실패: ' . $curlError
    ]);
}

$result = json_decode($response, true);

if ($status < 200 || $status >= 300) {
    error_log('OpenAI API error: ' . $response);
    respond(502, [
        'success' => false,
        'message' => '이미지 생성에 실패했습니다. API 키와 사용량 설정을 확인해주세요.'
    ]);
}

$generatedImage = $result['data'][0]['b64_json'] ?? null;

if (!$generatedImage) {
    respond(502, ['success' => false, 'message' => '생성된 이미지를 받지 못했습니다.']);
}

respond(200, [
    'success' => true,
    'image' => $generatedImage,
    'format' => 'png'
]);
?>