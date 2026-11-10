import { getDetailExtra } from '../data/dex.js';
import polaroid from '../assets/polaroid.png';
import stamp from '../assets/stamp.png';
import Screen from './Screen.jsx';

const pad = (n) => String(n).padStart(2, '0');
const formatDate = (d) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;

// collected: 도감에 등록된(수집 완료) 캐릭터인지 / record: 이 캐릭터가 태어난 기록 { date, note, photos }
export default function CharacterDetail({ character, title = '캐릭터 상세', meta, collected = false, record, onBack, actions }) {
  const extra = getDetailExtra(character.id);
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
        <span className="cd-art">{character.emoji}</span>
        {collected && <img className="cd-stamp" src={stamp} alt="수집 완료" />}
        <span className="cd-stars" aria-label={`희귀도 ${extra.rarity}`}>
          {[1, 2, 3].map((n) => (
            <span key={n} className={n <= extra.rarity ? 'on' : ''}>★</span>
          ))}
        </span>
      </div>
      {record?.date && <p className="cd-date">{formatDate(record.date)}</p>}
      <p className="cd-desc">{character.desc}</p>

      {record && (
        <>
          <h3 className="cd-heading">이런 순간에서 태어났어요</h3>
          <div className="cd-photos">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`cd-photo p${i}`}>
                {photos[i] ? <img src={photos[i]} alt={`기록 사진 ${i + 1}`} /> : <span>📷</span>}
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

      {extra.personality && (
        <p className="cd-line"><span className="cd-icon">✔</span>{extra.personality}</p>
      )}
      {extra.keywords.length > 0 && (
        <p className="cd-line"><span className="cd-icon">♡</span>{extra.keywords.join(' · ')}</p>
      )}
    </Screen>
  );
}
