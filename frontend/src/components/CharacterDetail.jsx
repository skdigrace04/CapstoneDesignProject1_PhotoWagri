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

// 정보 카드 아이콘 (선 아이콘, 24×24)
const INFO_ICONS = {
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  heart: <path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z" />,
  spark: <path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z" />,
};

// collected: 도감에 등록된(수집 완료) 캐릭터인지 / record: 이 캐릭터가 태어난 기록 { date, note, photos }
export default function CharacterDetail({ character, title = '캐릭터 상세', meta, collected = false, record, onBack, actions }) {
  const extra = detailOf(character);
  const photos = record?.photos ?? [];
  // 순서: 소개(✦) → 성격(✔) → 키워드(♡)
  const rows = [
    extra.desc && { icon: 'spark', label: '소개', value: extra.desc },
    extra.personality && { icon: 'check', label: '성격', value: extra.personality },
    extra.keywords.length > 0 && { icon: 'heart', label: '취향', value: extra.keywords.join(' · ') },
  ].filter(Boolean);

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

      {/* 정보 카드: 소개 → 성격 → 취향(키워드) */}
      {rows.length > 0 && (
        <div className="cd-info">
          {rows.map((r) => (
            <div key={r.label} className="cd-info-row">
              <span className="cd-info-icon"><svg viewBox="0 0 24 24" aria-hidden="true">{INFO_ICONS[r.icon]}</svg></span>
              <span className="cd-info-label">{r.label}</span>
              <span className="cd-info-value">{r.value}</span>
            </div>
          ))}
        </div>
      )}
    </Screen>
  );
}
