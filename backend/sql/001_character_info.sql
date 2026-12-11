-- 캐릭터 상세 정보 + 하루 1개 기록 제한
-- 실행: mysql -uroot -p photo_wagri < backend/sql/001_character_info.sql
-- (같은 사용자·같은 날짜 기록이 2개 이상 있으면 UNIQUE 추가가 실패하므로 먼저 정리할 것)

ALTER TABLE character_records
  ADD COLUMN name        VARCHAR(30)  NULL COMMENT '한글 이름 (AI 생성)'                 AFTER character_image,
  ADD COLUMN name_en     VARCHAR(30)  NULL COMMENT '영문 이름, 대문자 (AI 생성)'          AFTER name,
  ADD COLUMN description VARCHAR(255) NULL COMMENT '한 줄 소개 (AI 생성)'                AFTER name_en,
  ADD COLUMN personality VARCHAR(100) NULL COMMENT '성격 (AI 생성)'                      AFTER description,
  ADD COLUMN keywords    JSON         NULL COMMENT '키워드 3개 배열 (AI 생성)'           AFTER personality,
  ADD COLUMN rarity      TINYINT      NOT NULL DEFAULT 1 COMMENT '희귀도 1~3 (확률 배정)' AFTER keywords,
  ADD UNIQUE KEY uniq_user_date (userid, record_date);
