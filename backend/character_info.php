<?php
// 생성된 캐릭터 이미지를 보고 이름·영문 이름·소개·성격·키워드를 만드는 함수 모음
// (generate_character.php 에서 사용)

const CHARACTER_INFO_MODEL = 'gpt-5.4-mini';

// 희귀도 확률: ★ 60%, ★★ 30%, ★★★ 10%  (확률을 바꾸려면 여기만 수정)
const RARITY_WEIGHTS = [1 => 60, 2 => 30, 3 => 10];

function pickRarity(): int {
    $roll = random_int(1, array_sum(RARITY_WEIGHTS));
    foreach (RARITY_WEIGHTS as $rarity => $weight) {
        $roll -= $weight;
        if ($roll <= 0) {
            return $rarity;
        }
    }
    return 1;
}

// AI 호출이 실패해도 캐릭터 저장은 계속되도록 쓰는 기본값
function defaultCharacterInfo(): array {
    return [
        'name' => '이름 없는 친구',
        'name_en' => 'FRIEND',
        'description' => '오늘의 순간에서 태어난 작은 친구',
        'personality' => '수줍고 다정한',
        'keywords' => ['오늘', '기록', '추억'],
    ];
}

// 글자 수 자르기 (한글 포함). 서버 PHP 에 mbstring 확장이 없어도 동작하도록 정규식으로 처리
function cutText(string $text, int $max): string {
    preg_match_all('/./us', trim($text), $matches);
    return implode('', array_slice($matches[0], 0, $max));
}

/**
 * 캐릭터 PNG 를 보고 정보를 생성한다.
 * 실패하면 기본값을 돌려주고 error_log 에 남긴다 (예외를 던지지 않음).
 */
function generateCharacterInfo(string $apiKey, string $imageData, string $note = '', string $mimeType = 'image/png'): array {
    $instruction = "이 이미지는 사용자의 하루 사진으로 만든 귀여운 2D 판타지 생물 캐릭터입니다.\n"
        . "캐릭터 도감에 들어갈 정보를 한국어로 만들어 주세요.\n"
        . "- name: 캐릭터의 생김새나 특징이 드러나는 귀여운 한글 이름, 2~6글자, 띄어쓰기 없이 (예: 별밤냥, 새싹멍, 구름토끼)\n"
        . "- name_en: 영문 애칭 한 단어, 대문자, 3~10글자 (예: STARRY, SPROUT, CLOUDY)\n"
        . "- description: 생김새를 담은 한 문장 소개, 40자 이내, '~하는 ~' 같은 명사형으로 끝내기 (예: 머리에 새싹이 자라는 포근한 강아지)\n"
        . "- personality: 성격을 나타내는 짧은 표현, 15자 이내, '~한'으로 끝내기 (예: 느긋하고 다정한)\n"
        . "- keywords: 캐릭터와 어울리는 짧은 키워드 정확히 3개, 각 8자 이내 (예: 밤하늘, 별, 야식)";

    if ($note !== '') {
        $instruction .= "\n\n사용자가 남긴 오늘의 한마디(참고만 할 것): " . cutText($note, 100);
    }

    $payload = [
        'model' => CHARACTER_INFO_MODEL,
        'reasoning_effort' => 'low',
        'messages' => [[
            'role' => 'user',
            'content' => [
                ['type' => 'text', 'text' => $instruction],
                ['type' => 'image_url', 'image_url' => [
                    'url' => 'data:' . $mimeType . ';base64,' . base64_encode($imageData),
                    'detail' => 'low',
                ]],
            ],
        ]],
        'response_format' => [
            'type' => 'json_schema',
            'json_schema' => [
                'name' => 'character_info',
                'strict' => true,
                'schema' => [
                    'type' => 'object',
                    'additionalProperties' => false,
                    'required' => ['name', 'name_en', 'description', 'personality', 'keywords'],
                    'properties' => [
                        'name' => ['type' => 'string'],
                        'name_en' => ['type' => 'string'],
                        'description' => ['type' => 'string'],
                        'personality' => ['type' => 'string'],
                        'keywords' => ['type' => 'array', 'items' => ['type' => 'string']],
                    ],
                ],
            ],
        ],
    ];

    $ch = curl_init('https://api.openai.com/v1/chat/completions');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . $apiKey,
            'Content-Type: application/json',
        ],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 20,
        CURLOPT_TIMEOUT => 60,
    ]);
    $response = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);

    if ($response === false || $status < 200 || $status >= 300) {
        error_log('Character info request failed: ' . ($response === false ? $curlError : $response));
        return defaultCharacterInfo();
    }

    $content = json_decode($response, true)['choices'][0]['message']['content'] ?? null;
    $info = is_string($content) ? json_decode($content, true) : null;

    if (!is_array($info)) {
        error_log('Character info parse failed: ' . $response);
        return defaultCharacterInfo();
    }

    // 길이·형식 정리 (DB 칸 크기와 화면에 맞게)
    $fallback = defaultCharacterInfo();
    $name = cutText(str_replace(' ', '', (string) ($info['name'] ?? '')), 10);
    $nameEn = strtoupper(preg_replace('/[^A-Za-z]/', '', (string) ($info['name_en'] ?? '')));
    $keywords = array_values(array_filter(array_map(
        fn($k) => cutText((string) $k, 10),
        is_array($info['keywords'] ?? null) ? $info['keywords'] : []
    )));

    return [
        'name' => $name !== '' ? $name : $fallback['name'],
        'name_en' => $nameEn !== '' ? substr($nameEn, 0, 12) : $fallback['name_en'],
        'description' => cutText((string) ($info['description'] ?? ''), 80) ?: $fallback['description'],
        'personality' => cutText((string) ($info['personality'] ?? ''), 30) ?: $fallback['personality'],
        'keywords' => count($keywords) ? array_slice($keywords, 0, 3) : $fallback['keywords'],
    ];
}
