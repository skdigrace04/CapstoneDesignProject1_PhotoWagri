# 📸 포토와그리 (Photo Wagri)

> 오늘 찍은 사진 한 장이 나만의 캐릭터가 되는 **AI 사진 일기 & 캐릭터 수집 웹 서비스**

중앙대학교 캡스톤 디자인 프로젝트 1 (2026.10 ~ 2026.12)
<br>
<br>
중간 발표: https://youtu.be/1R6gXciLeLU

<!-- 📌 여기에 대표 스크린샷/GIF를 넣어주세요 (탄생 화면, 도감, 캘린더 방) -->
<!-- ![메인 화면](docs/main.png) -->

<br>

## 소개

하루에 한 번, 그날의 사진(1~3장)과 한마디를 기록하면 AI가 사진 속 색·무늬·특징을 담은 **세상에 하나뿐인 캐릭터**를 만들어 줍니다.
만들어진 캐릭터는 캘린더의 그날 방에 들어가 인사하고, 뛰고, 앉고, 걸으며 살아 움직이고, 도감에 모여 나의 하루들을 한눈에 돌아볼 수 있습니다.

<br>

## 주요 기능

| 기능 | 설명 |
|---|---|
| **AI 캐릭터 생성** | 사진 1~3장을 업로드하면 레퍼런스 이미지 3장(체형·얼굴·화풍) 기준으로 일관된 2D 캐릭터를 생성 (투명 배경 PNG) |
| **AI 캐릭터 정보** | 생성된 캐릭터 이미지를 보고 이름(한/영)·한 줄 소개·성격·키워드 3개를 AI가 작성, 희귀도(★~★★★)는 확률로 배정 |
| **모션 GIF 생성** | 캐릭터마다 인사·점프·앉기·걷기 4종의 8프레임 GIF를 **백그라운드 작업**으로 생성 |
| **캘린더 & 방** | 날짜별로 캐릭터가 사는 방. 기본 숨쉬기 모션 + 몇 초마다 무작위 특수 모션, 터치하면 반응 |
| **도감** | 모은 캐릭터를 희귀도·정보와 함께 모아 보기 |
| **기록하기** | 하루 1개 기록 (미래 날짜·중복 날짜 차단), 생성 진행 화면 → 탄생 화면 연출 |
| **회원** | 회원가입(아이디 중복 확인)·로그인·세션 유지 |

<br>

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| Frontend | React 18, Vite 5, JavaScript, CSS |
| Backend | PHP 8 |
| Database | MySQL |
| AI | OpenAI Images API, OpenAI 텍스트 모델 |
| 협업 | Git, GitHub |

<br>

## 시스템 구조

```
[React (Vite)]  ──fetch──▶  [PHP API]  ──▶  [MySQL]
                               │
                               ├──▶ OpenAI Images API   (캐릭터 PNG 생성, 요청 안에서 처리)
                               ├──▶ OpenAI 텍스트 모델   (이름·소개·성격·키워드)
                               │
                               └──▶ motion_worker.php × 4 (백그라운드 프로세스)
                                        └──▶ OpenAI Images API (모션 GIF) → DB 상태 갱신
```

```
backend/
├── generate_character.php   # 사진 검증 → 캐릭터 생성 → 정보 생성 → DB 저장 → 모션 작업 시작
├── character_info.php       # 캐릭터 이름·소개·성격·키워드 생성, 희귀도 확률
├── motion_generator.php     # 모션 프롬프트, GIF 요청, 백그라운드 워커 실행
├── motion_worker.php        # (CLI 전용) 모션 GIF 1개 생성 후 DB 갱신
├── characters.php           # 내 캐릭터 목록 + 모션 상태 조회
├── storage_image.php        # 본인 이미지 파일만 내려주는 접근 제어
├── login.php / post.php / check_id.php / session_check.php / logout.php
└── sql/                     # 스키마 변경 스크립트
frontend/src/
├── components/              # 화면 단위 컴포넌트 (캘린더, 도감, 기록하기, 탄생 화면 등)
├── hooks/                   # useCharacterMotion (모션 재생 규칙), useIdleMotion, useViewStack
├── state/AppData.jsx        # 앱 전역 데이터
└── utils/gifFrames.js       # GIF 프레임 처리
```

<br>

## 기술적으로 고민한 점

### 1. 오래 걸리는 AI 작업을 요청 밖으로 분리
모션 GIF는 1개에 1분 안팎, 캐릭터 하나당 4개가 필요합니다. 이를 웹 요청 안에서 처리하면 사용자가 수 분을 기다려야 하고, 개발 서버(`php -S`)는 요청을 한 번에 하나만 처리해 다른 요청까지 막혔습니다.
→ 캐릭터 PNG만 먼저 만들어 바로 보여주고, 모션은 **CLI 워커 프로세스 4개를 띄워 병렬로 생성**하도록 분리했습니다.
→ 진행 상태는 `character_motions` 테이블의 `running / done / failed`로 관리하고, 프론트는 목록을 다시 받을 때 완성된 모션부터 재생합니다. 모션이 막 생긴 캐릭터는 인사(hi) 모션부터 보여줍니다.
→ 모션이 실패해도 캐릭터 생성은 성공으로 처리해, 부가 기능의 실패가 핵심 기능을 막지 않게 했습니다.

### 2. AI 호출 비용을 줄이는 검증 순서
AI 이미지 생성은 호출마다 비용이 듭니다. 그래서 **비싼 작업 전에 싼 검증을 먼저** 하도록 순서를 정했습니다.
- 로그인 → 날짜 형식·미래 날짜 → **이미 기록한 날짜인지 DB 확인** → 사진 개수(1~3)·크기(10MB)·실제 이미지 형식 검사 → AI 호출
- 동시에 두 번 요청하는 경우까지 막기 위해 DB에 `UNIQUE (userid, record_date)` 제약을 두고, 저장 실패 시 이미 저장한 이미지 파일을 정리합니다.

### 3. 캐릭터 일관성을 위한 프롬프트 설계
사진만 넣으면 캐릭터마다 화풍과 체형이 제각각이었습니다.
→ 레퍼런스 이미지의 **역할을 나눠** 전달했습니다 (1·2번: 체형·얼굴 비율, 3번: 화풍·외곽선, 4~6번: 사용자 사진은 *영감*으로만).
→ 모션 생성에서는 동작 시트에서 *움직임*만 가져오고 체형은 유지하도록 하고, 팔·다리가 짧은 캐릭터를 위한 대체 동작 규칙(adapt)을 모션별로 정의했습니다.

### 4. 보안과 안정성
- 모든 쿼리에 **Prepared Statement** 사용, 비밀번호는 `password_hash`로 저장
- API 키는 환경변수로만 관리하고, PHP 오류는 화면 대신 서버 로그에만 기록 (오류 메시지에 키가 노출되지 않도록)
- 업로드 파일은 `is_uploaded_file`, `getimagesize`로 실제 이미지인지 확인
- 사용자 원본 사진은 저장소에 올리지 않고(.gitignore), `storage_image.php`를 거쳐 **본인 파일만** 볼 수 있게 제한
- AI 정보 생성이 실패하면 기본값으로 저장을 이어가도록 처리

<br>

## DB 설계 (일부)

```sql
-- 캐릭터 기록: 사용자당 하루 1개
character_records (record_id PK, userid, record_date, character_image,
                  name, name_en, description, personality, keywords JSON, rarity, note,
                  UNIQUE (userid, record_date))

-- 캐릭터 모션: 캐릭터 1개당 4행 (hi, jump, sit, walk)
character_motions (motion_id PK, record_id FK → character_records ON DELETE CASCADE,
                   motion, status, gif_path, error,
                   UNIQUE (record_id, motion))
```

<br>

## 실행 방법

**요구 사항**: PHP 8 (cURL 확장), MySQL 8, Node.js 18+, OpenAI API 키

```bash
# 1. DB 준비 (photo_wagri 데이터베이스 생성 후)
mysql -u root -p photo_wagri < backend/sql/001_character_info.sql
mysql -u root -p photo_wagri < backend/sql/002_character_motions.sql

# 2. 백엔드 (API 키는 환경변수로)
export OPENAI_API_KEY=sk-...
php -S localhost:8000 -t backend

# 3. 프론트엔드 (Vite가 API 요청을 localhost:8000으로 프록시)
cd frontend
npm install
npm run dev
```

DB 접속 정보는 `backend/dbconn.php`에서 수정합니다.
