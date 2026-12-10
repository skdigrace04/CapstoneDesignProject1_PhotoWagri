import { useEffect, useRef, useState } from 'react';

// 오늘 기록하기 (피그마 '오늘 기록하기' 390×844 기준)
// 순서: 노트 카드(날짜·질문) → 오늘의 순간(사진, 왼쪽부터 채움) → 오늘의 한마디(글) → 하단 만들기 버튼

const MAX_PHOTOS = 3;
const MAX_NOTE = 100;

const pad = (n) => String(n).padStart(2, '0');

const ArrowLeft = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></svg>
);

const ImagePlus = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M16 5h6" /><path d="M19 2v6" />
    <path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5" />
    <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    <circle cx="9" cy="9" r="2" />
  </svg>
);

// 웃는 얼굴 장식 (시안의 이미지 자리 — 실제 이미지를 주시면 교체)
const SmileFace = () => (
  <svg className="rec-face" viewBox="0 0 58 58" aria-hidden="true">
    <circle cx="29" cy="29" r="25" fill="#F2C391" stroke="#705B4C" strokeWidth="2.2" />
    <path d="M18 26q3-4 6 0M34 26q3-4 6 0" fill="none" stroke="#63513D" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M21 33q8 9 16 0" fill="#63513D" stroke="#63513D" strokeWidth="2" strokeLinejoin="round" />
    <ellipse cx="15" cy="33" rx="4" ry="2.4" fill="#DB936E" opacity=".7" />
    <ellipse cx="43" cy="33" rx="4" ry="2.4" fill="#DB936E" opacity=".7" />
  </svg>
);

export default function WritePage({ date, onBack, onSubmit, submitting = false }) {
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState([]); // { id, file, url }
  const [warning, setWarning] = useState('');
  const inputRef = useRef(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  // 화면을 떠날 때 미리보기 URL 해제
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const addPhotos = (e) => {
    const files = Array.from(e.target.files).filter((f) => f.type.startsWith('image/'));
    e.target.value = ''; // 같은 파일을 다시 고를 수 있게 초기화
    if (!files.length) return;

    const room = MAX_PHOTOS - photos.length;
    const added = files.slice(0, room).map((file) => ({
      id: `${file.name}-${file.size}-${Math.random()}`,
      file,
      url: URL.createObjectURL(file),
    }));
    setPhotos([...photos, ...added]);
    // 3장을 넘게 고르면 앞에서부터 남은 칸 수만큼만 넣는다
    setWarning(files.length > room ? `사진은 최대 ${MAX_PHOTOS}장까지예요. 앞의 ${room}장만 넣었어요.` : '');
  };

  const removePhoto = (id) => {
    const target = photos.find((p) => p.id === id);
    if (target) URL.revokeObjectURL(target.url);
    setPhotos(photos.filter((p) => p.id !== id));
    setWarning('');
  };

  const ready = photos.length > 0 && !submitting;

  const submit = () => {
    if (!ready) return;
    onSubmit({ date, note: note.trim(), photos: photos.map((p) => p.file) });
  };

  const slots = Array.from({ length: MAX_PHOTOS }, (_, i) => photos[i] ?? null);

  return (
    <div className="rec">
      <header className="rec-header">
        <button className="rec-back" onClick={onBack} aria-label="뒤로가기"><ArrowLeft /></button>
        <h2 className="rec-title">오늘 기록하기</h2>
        <span className="rec-header-space" />
      </header>

      <div className="rec-body">
        {/* 오늘의 노트: 날짜 + 질문 말풍선 */}
        <section className="rec-card">
          <span className="rec-tape" />
          <div className="rec-date-row">
            {/* 월·일을 항상 두 자리로 (예: 2026. 02. 05) */}
            <span className="rec-date">{date.getFullYear()}. {pad(date.getMonth() + 1)}. {pad(date.getDate())}</span>
            <span className="rec-rule" />
          </div>
          <div className="rec-ask">
            <svg className="rec-bubble" viewBox="0 0 254 52" preserveAspectRatio="none" aria-hidden="true">
              <path vectorEffect="non-scaling-stroke" d="M12 2.5C70 1 180 1.5 240 2.5C248 3 251.5 8 251.5 16V30C251.5 38 248 42 240 42.5H222L230 50L210 42.5C150 43.5 70 43 12 42.5C5 42 2.5 37 2.5 30V15C2.5 7 5 3 12 2.5Z" />
            </svg>
            <p className="rec-question">오늘은 어떤 하루였나요?</p>
            <SmileFace />
          </div>
        </section>

        {/* 오늘의 순간: 사진 (위) */}
        <section className="rec-moment">
          <div className="rec-photo-head">
            <h3 className="rec-label">오늘의 순간</h3>
            <p className="rec-help">사진으로 오늘을 남겨보세요. 사진 속 순간에서 챠카몬이 태어나요. (최대 3장)</p>
          </div>
          <div className="rec-slots">
            {slots.map((photo, i) =>
              photo ? (
                <div key={photo.id} className="rec-slot filled">
                  <img src={photo.url} alt={`선택한 사진 ${i + 1}`} />
                  <button className="rec-remove" onClick={() => removePhoto(photo.id)} aria-label="사진 삭제">×</button>
                </div>
              ) : i === photos.length ? (
                // 추가 버튼은 첫 번째 빈칸(왼쪽부터 채워짐)에만. 한 번에 여러 장 골라도 됨
                <button key={`empty-${i}`} className="rec-slot add" onClick={() => inputRef.current.click()}>
                  <ImagePlus />
                  <span>사진 추가</span>
                </button>
              ) : (
                <div key={`empty-${i}`} className="rec-slot idle" aria-hidden="true" />
              )
            )}
          </div>
          <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={addPhotos} />
          {warning && <p className="rec-warning" role="alert">{warning}</p>}
        </section>

        {/* 오늘의 한마디: 글 (아래) */}
        <section className="rec-words">
          <label className="rec-label" htmlFor="note">오늘의 한마디</label>
          <div className="rec-input">
            <textarea
              id="note"
              value={note}
              maxLength={MAX_NOTE}
              placeholder="오늘 있었던 일이나 기억하고 싶은 감정을 자유롭게 적어주세요."
              onChange={(e) => setNote(e.target.value)}
            />
            <span className="rec-count">{note.length} / {MAX_NOTE}</span>
          </div>
        </section>
      </div>

      {/* 하단 만들기 영역 */}
      <footer className="rec-footer">
        <p className="rec-guide">
          {submitting ? '챠카몬이 태어나는 중이에요. 잠시만 기다려 주세요!' : '오늘의 기록으로 나만의 챠카몬이 탄생해요!'}
        </p>
        <button className={`rec-make ${ready ? 'on' : ''}`} onClick={submit} disabled={!ready}>
          {submitting ? '만드는 중...' : '챠카몬 만들기'}
        </button>
      </footer>
    </div>
  );
}
