import { useEffect, useRef, useState } from 'react';

const MAX_PHOTOS = 3;
const MAX_NOTE = 100;

export default function WritePage({ date, onBack, onSubmit, generating = false }) {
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
    setWarning(files.length > room ? `사진은 최대 ${MAX_PHOTOS}장까지 선택할 수 있어요.` : '');
  };

  const removePhoto = (id) => {
    const target = photos.find((p) => p.id === id);
    if (target) URL.revokeObjectURL(target.url);
    setPhotos(photos.filter((p) => p.id !== id));
    setWarning('');
  };

  const submit = () => {
    if (photos.length === 0) {
      setWarning('사진을 1장 이상 선택해주세요.'); // 플로우: 사진 추가 안내
      return;
    }
    onSubmit({ date, note: note.trim(), photos: photos.map((p) => p.file) });
  };

  const slots = Array.from({ length: MAX_PHOTOS }, (_, i) => photos[i] ?? null);
  const canSubmit = photos.length > 0 && !generating;
  // 월·일을 항상 두 자리로 (예: 2026.11.02)
  const dateText = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;

  return (
    <div className="write-page">
      <header className="write-header">
        <button type="button" className="write-back" onClick={onBack} aria-label="뒤로가기">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h2>오늘 기록하기</h2>
      </header>

      <div className="write-body">
        {/* 날짜 + 말풍선 카드 (위에 마스킹테이프) */}
        <section className="write-card">
          <span className="write-tape" aria-hidden="true" />
          <p className="write-card-date">
            <span>{dateText}</span>
          </p>
          <div className="write-card-row">
            <p className="write-bubble">오늘은 어떤 하루였나요?</p>
            <svg className="write-face" viewBox="0 0 64 64" aria-hidden="true">
              <path d="M32 6c14 0 25 11 25 25S46 56 32 56c-5 0-9-1-13-3l-9 5 3-9C9 44 7 38 7 31 7 17 18 6 32 6z" fill="#fffdf6" stroke="#4a3426" strokeWidth="2.6" strokeLinejoin="round" />
              <path d="M22 26a3 4 0 1 0 0.01 0M40 26a3 4 0 1 0 0.01 0" fill="#4a3426" stroke="#4a3426" strokeWidth="2.4" />
              <path d="M23 36c4 7 14 7 18 0z" fill="#4a3426" />
              <path d="M28 40c2 2 6 2 8 0" fill="none" stroke="#e98a7a" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
        </section>

        <label className="write-label" htmlFor="note">오늘의 한마디</label>
        <div className="write-note-box">
          <textarea
            id="note"
            className="write-note"
            value={note}
            maxLength={MAX_NOTE}
            placeholder="오늘 있었던 일이나 기억하고 싶은 감정을 자유롭게 적어주세요."
            onChange={(e) => setNote(e.target.value)}
          />
          <span className="write-count">{note.length}/{MAX_NOTE}</span>
        </div>

        <h3 className="write-label">오늘의 순간</h3>
        <p className="write-sub">사진으로 오늘을 남겨보세요 (최대 {MAX_PHOTOS}장)</p>
        <div className="photo-slots">
          {slots.map((photo, i) =>
            photo ? (
              <div key={photo.id} className="photo-slot filled">
                <img src={photo.url} alt={`선택한 사진 ${i + 1}`} />
                <button type="button" className="photo-remove" onClick={() => removePhoto(photo.id)} aria-label="사진 삭제">×</button>
              </div>
            ) : (
              <button
                key={`empty-${i}`}
                type="button"
                className="photo-slot empty"
                onClick={() => inputRef.current.click()}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M13 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-6" />
                  <path d="m3 17 5-5 4 4 2-2 7 7" />
                  <circle cx="9" cy="8.5" r="1.6" />
                  <path d="M18 2.5v6M15 5.5h6" />
                </svg>
                <span>사진 추가</span>
              </button>
            )
          )}
        </div>
        <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={addPhotos} />

        <p className="write-warning" role="alert">{warning}</p>
      </div>

      <div className="write-footer">
        <p>오늘의 기록으로 나만의 차카몬이 탄생해요!</p>
        <button type="button" className="write-submit" onClick={submit} disabled={!canSubmit}>
          {generating ? '차카몬 만드는 중…' : '차카몬 만들기'}
        </button>
      </div>
    </div>
  );
}
