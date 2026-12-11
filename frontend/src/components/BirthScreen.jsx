// 챠카몬 탄생 화면: 캐릭터 생성 직후 보여준다. (피그마 시안 '챠카몬 탄생' 390×844 기준)
// image: 생성된 캐릭터 이미지 URL / character: 서버가 돌려준 정보 / photos: 이번에 올린 사진 URL들

const Sparkle = ({ className }) => (
  <svg className={`birth-sparkle ${className}`} viewBox="0 0 30 30" aria-hidden="true">
    <path d="M15 1.5C16 10 20 14 28.5 15C20 16 16 20 15 28.5C14 20 10 16 1.5 15C10 14 14 10 15 1.5Z" />
  </svg>
);

const GiftIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13" />
    <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
    <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
  </svg>
);

const BookIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
  </svg>
);

export default function BirthScreen({ image, character, photos = [], onAcquire, onOpenDex }) {
  return (
    <div className="birth">
      <div className="birth-story">
        {/* 탄생 안내: 몽글몽글 구름 말풍선 */}
        <div className="birth-guide">
          <svg className="birth-cloud" viewBox="0 0 338 132" preserveAspectRatio="none" aria-hidden="true">
            <path
              vectorEffect="non-scaling-stroke"
              d="M40 26 A34 34 0 0 1 104.5 26 A34 34 0 0 1 169 26 A34 34 0 0 1 233.5 26 A34 34 0 0 1 298 26
                 A42 42 0 0 1 298 106
                 A34 34 0 0 1 233.5 106 A34 34 0 0 1 169 106 A34 34 0 0 1 104.5 106 A34 34 0 0 1 40 106
                 A42 42 0 0 1 40 26 Z"
            />
          </svg>
          <p className="birth-guide-text">오늘의 기억 속에서<br />새로운 챠카몬이 태어났어요!</p>
        </div>

        {/* 기억에서 태어나는 순간: 사진 위로 캐릭터가 튀어나옴 */}
        <div className="birth-moment">
          <div className="birth-photos">
            {photos.map((src, i) => (
              <div key={src} className="birth-polaroid" style={{ animationDelay: `${i * 0.08}s` }}>
                <img src={src} alt={`오늘의 사진 ${i + 1}`} />
              </div>
            ))}
          </div>
          <span className="birth-glow" />
          <span className="birth-shadow" />
          {/* 뿅! 등장 순간 뒤에서 퍼지는 빛 고리 + 사방으로 터지는 빛줄기 */}
          <span className="birth-burst" />
          <span className="birth-rays">
            {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--a': `${i * 36}deg` }} />)}
          </span>
          <div className="birth-char">
            <img src={image} alt={character?.name ?? '새로운 챠카몬'} />
          </div>
          <Sparkle className="s1" />
          <Sparkle className="s2" />
          <Sparkle className="s3" />
        </div>

        {/* 챠카몬 정보 */}
        <div className="birth-info">
          {/* 캐릭터 설명 한 줄 (예: 딸기와 초콜릿을 얹은 말랑말랑한 디저트 정령) */}
          <p className="birth-expect">{character?.description || '오늘의 기억에서 태어난 작은 친구'}</p>
          <h2 className="birth-name">{character?.name ?? '새로운 챠카몬'}</h2>
        </div>

        {/* 하단 버튼 */}
        <div className="birth-actions">
          <button className="birth-btn primary" onClick={onAcquire}>
            <GiftIcon />
            챠카몬 획득하기
          </button>
          <button className="birth-btn" onClick={onOpenDex}>
            <BookIcon />
            도감 보기
          </button>
        </div>
      </div>
    </div>
  );
}
