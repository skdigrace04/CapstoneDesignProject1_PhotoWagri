-- 캐릭터 모션(GIF) 저장
-- 실행: mysql -uroot -p photo_wagri < backend/sql/002_character_motions.sql
-- 캐릭터 1개당 모션 4개(hi, jump, sit, walk) 행이 생김. 캐릭터 기록을 지우면 같이 지워짐

CREATE TABLE IF NOT EXISTS character_motions (
  motion_id   INT          NOT NULL AUTO_INCREMENT,
  record_id   INT          NOT NULL,
  motion      VARCHAR(20)  NOT NULL COMMENT 'hi | jump | sit | walk',
  status      VARCHAR(10)  NOT NULL DEFAULT 'running' COMMENT 'running(만드는 중) | done(완료) | failed(실패)',
  gif_path    VARCHAR(255) NULL     COMMENT 'photo_wagri_storage 기준 상대 경로 (motions/<record_id>/<motion>_xxxx.gif)',
  error       VARCHAR(255) NULL     COMMENT '실패 이유',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (motion_id),
  UNIQUE KEY uniq_record_motion (record_id, motion),
  CONSTRAINT character_motions_ibfk_1 FOREIGN KEY (record_id) REFERENCES character_records (record_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
