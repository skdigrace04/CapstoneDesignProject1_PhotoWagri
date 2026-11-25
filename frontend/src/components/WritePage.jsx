import { useEffect, useRef, useState } from 'react';

const MAX_PHOTOS = 3;
const MAX_NOTE = 100;

export default function WritePage({ date, onBack, onSubmit }) {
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

  return (
    <div className="subpage write-page">
      <header className="subpage-header">
        <button onClick={onBack} aria-label="뒤로가기">←</button>
        <h2>기록하기</h2>
        <span className="write-date">
          {/* 월·일을 항상 두 자리로 (예: 2026.11.02) */}
          {date.getFullYear()}.{String(date.getMonth() + 1).padStart(2, '0')}.{String(date.getDate()).padStart(2, '0')}
        </span>
      </header>

      <div className="write-body">
        <label className="write-label" htmlFor="note">오늘의 한마디</label>
        <textarea
          id="note"
          className="write-note"
          value={note}
          maxLength={MAX_NOTE}
          placeholder="오늘은 어떤 하루였나요?"
          onChange={(e) => setNote(e.target.value)}
        />
        <span className="write-count">{note.length} / {MAX_NOTE}</span>

        <label className="write-label">
          사진 <small>({photos.length} / {MAX_PHOTOS})</small>
        </label>
        <div className="photo-slots">
          {slots.map((photo, i) =>
            photo ? (
              <div key={photo.id} className="photo-slot filled">
                <img src={photo.url} alt={`선택한 사진 ${i + 1}`} />
                <button className="photo-remove" onClick={() => removePhoto(photo.id)} aria-label="사진 삭제">×</button>
              </div>
            ) : (
              <button
                key={`empty-${i}`}
                className="photo-slot empty"
                onClick={() => inputRef.current.click()}
                aria-label="사진 추가"
              >
                +
              </button>
            )
          )}
        </div>
        <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={addPhotos} />

        <p className="write-warning" role="alert">{warning}</p>
      </div>

      <div className="write-footer">
        <button className="title-btn" onClick={submit}>캐릭터 생성하기</button>
      </div>
    </div>
  );
}
