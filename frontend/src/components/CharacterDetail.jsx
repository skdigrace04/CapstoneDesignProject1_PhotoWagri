import { getDetailExtra } from '../data/dex.js';
import polaroid from '../assets/polaroid.png';
import stamp from '../assets/stamp.png';
import Screen from './Screen.jsx';

const pad = (n) => String(n).padStart(2, '0');
const formatDate = (d) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;

// 상세 정보: 내가 만든 캐릭터(서버 데이터)는 자기 값을, 교환용 더미 캐릭터는 dex.js 값을 사용
const detailOf = (character) =>
  character.image
    ? {
        en: character.nameEn,
        rarity: character.rarity,
        personality: character.personality,
        keywords: character.keywords ?? [],
        desc: character.description,
      }
    : { ...getDetailExtra(character.id), desc: character.desc };

// collected: 도감에 등록된(수집 완료) 캐릭터인지 / record: 이 캐릭터가 태어난 기록 { date, note, photos }
export default function CharacterDetail({ character, title = '캐릭터 상세', meta, collected = false, record, onBack, actions }) {
  const extra = detailOf(character);
  const photos = record?.photos ?? [];

  return (
    <Screen title={title} onBack={onBack} footer={actions} className="detail-screen">
      <div className="cd-name">
        {extra.en && <span className="cd-en">{extra.en}</span>}
        <span className="cd-ko">{character.name}</span>
      </div>
      {meta && <p className="cd-meta">{meta}</p>}

      <div className="cd-polaroid">
        <img src={polaroid} alt="" />
        {character.image
          ? <img className="cd-art-img" src={character.image} alt={character.name} />
          : <span className="cd-art">{character.emoji}</span>}
        {collected && <img className="cd-stamp" src={stamp} alt="수집 완료" />}
        <span className="cd-stars" aria-label={`희귀도 ${extra.rarity}`}>
          {[1, 2, 3].map((n) => (
            <span key={n} className={n <= extra.rarity ? 'on' : ''}>★</span>
          ))}
        </span>
      </div>
      {record?.date && <p className="cd-date">{formatDate(record.date)}</p>}

      {record && (
        <>
          <h3 className="cd-heading">이런 순간에서 태어났어요</h3>
          <div className="cd-photos">
            {/* 사진 수만큼만 액자 (가운데 정렬). 사진이 없는 더미 캐릭터는 빈 액자 3개 */}
            {(photos.length ? photos : [null, null, null]).map((src, i) => (
              <div key={src ?? i} className={`cd-photo p${i}`}>
                {src ? <img src={src} alt={`기록 사진 ${i + 1}`} /> : <span>📷</span>}
              </div>
            ))}
          </div>
          {record.note && (
            <div className="cd-memo">
              <p>{record.note}</p>
            </div>
          )}
        </>
      )}

      {/* 캐릭터 설명 → 성격(✔) → 키워드(♡) 순서 */}
      {extra.desc && (
        <p className="cd-line"><span className="cd-icon">✦</span>{extra.desc}</p>
      )}
      {extra.personality && (
        <p className="cd-line"><span className="cd-icon">✔</span>{extra.personality}</p>
      )}
      {extra.keywords.length > 0 && (
        <p className="cd-line"><span className="cd-icon">♡</span>{extra.keywords.join(' · ')}</p>
      )}
    </Screen>
  );
}
