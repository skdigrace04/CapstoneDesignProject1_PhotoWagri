import { useEffect, useRef, useState } from 'react';
import load1 from '../assets/load1.png';
import load2 from '../assets/load2.png';
import load3 from '../assets/load3.png';
import wagri from '../assets/wagri.png';

// 챠카몬 생성 중 화면 (피그마 '차카몬 생성 중' 390×828 기준)
// - 서버는 진행률을 알려주지 않으므로 지난 시간으로 추정해서 게이지를 채움 (끝나기 전엔 95% 를 넘지 않음)
// - 게이지에 맞춰 단계(그림 load1 → load2 → load3 + 문구)가 바뀜
// status: running(만드는 중) | done(완료 → 100% 채우고 onFinished) | failed(실패 카드)

const STAGES = [
  { image: load1, text: '사진 속 기억을 모으고 있어요', step: '기억 모으기' },
  { image: load2, text: '기억 속에서 챠카몬을 찾고 있어요', step: '챠카몬 찾기' },
  { image: load3, text: '챠카몬이 사진 밖으로 나오고 있어요', step: '탄생 준비' },
];
const EXPECTED_SECONDS = 35; // 추정 곡선 기준 (이 시간에 약 60%, 1분에 약 80%)
const MAX_BEFORE_DONE = 95;

const Sparkle = ({ className, color }) => (
  <svg className={`gen-sparkle ${className}`} viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 1C10.7 7 13 9.3 19 10C13 10.7 10.7 13 10 19C9.3 13 7 10.7 1 10C7 9.3 9.3 7 10 1Z" fill={color} />
  </svg>
);

export default function GeneratingScreen({ photos = [], note = '', status = 'running', message = '', onFinished, onRetry, onBack }) {
  const [percent, setPercent] = useState(0);
  const startRef = useRef(Date.now());

  // 다시 시도하면 처음부터
  useEffect(() => {
    if (status === 'running') {
      startRef.current = Date.now();
      setPercent(0);
    }
  }, [status]);

  // 만드는 중: 시간에 따라 천천히 차오름
  useEffect(() => {
    if (status !== 'running') return undefined;
    const timer = setInterval(() => {
      const t = (Date.now() - startRef.current) / 1000;
      setPercent(MAX_BEFORE_DONE * (1 - Math.exp(-t / EXPECTED_SECONDS)));
    }, 200);
    return () => clearInterval(timer);
  }, [status]);

  // 완료: 100% 까지 채우고 잠깐 보여준 뒤 탄생 화면으로
  useEffect(() => {
    if (status !== 'done') return undefined;
    setPercent(100);
    const timer = setTimeout(() => onFinished?.(), 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const stageIndex = percent >= 66 ? 2 : percent >= 33 ? 1 : 0;
  const stage = STAGES[stageIndex];
  const shown = Math.floor(percent);

  return (
    <div className="gen" role="status" aria-live="polite">
      {/* 기억 수집 안내: 구름 + 작은 별, 문구 */}
      <section className="gen-guide">
        <div className="gen-cloud-wrap" aria-hidden="true">
          <svg className="gen-cloud" viewBox="0 0 116 52" preserveAspectRatio="none">
            <path
              vectorEffect="non-scaling-stroke"
              d="M20 46C9 46 3 39 5 31C7 24 13 21 19 22C19 13 27 7 36 9C41 2 54 0 62 6C69 1 82 3 86 12C95 10 104 16 104 25C112 27 115 34 112 40C110 44 106 46 101 46Z"
            />
          </svg>
          <Sparkle className="c1" color="#E7D4AE" />
          <Sparkle className="c2" color="#B85D3F" />
          <span className="gen-dust c3" />
        </div>
        <div className="gen-texts">
          <h2 className="gen-title">챠카몬이 태어나는 중이에요</h2>
          <p className="gen-sub">사진 속 기억을 모아 새로운 친구를 빚고 있어요</p>
        </div>
      </section>

      {/* 고른 사진 (1~3장) */}
      <section className="gen-photos">
        {photos.map((src, i) => (
          <div key={src} className="gen-photo" style={{ animationDelay: `${i * 0.12}s` }}>
            <img src={src} alt={`고른 사진 ${i + 1}`} />
          </div>
        ))}
      </section>

      {status === 'failed' ? (
        /* 실패 카드: 가운데 그림·게이지 자리를 대신함 */
        <section className="gen-fail">
          <h3>앗, 챠카몬이 길을 잃었어요</h3>
          <p>{message || '잠시 후 다시 시도해 주세요.'}</p>
          <button type="button" className="gen-btn primary" onClick={onRetry}>다시 시도하기</button>
          <button type="button" className="gen-btn" onClick={onBack}>기록 화면으로 돌아가기</button>
        </section>
      ) : (
        <>
          {/* 새로운 챠카몬의 기척: 단계 그림 */}
          <section className="gen-stage" aria-hidden="true">
            <span className="gen-glow" />
            <span className="gen-shadow" />
            <svg className="gen-line l2" viewBox="0 0 30 29"><path d="M4 25C12 22 20 14 26 4" /><path d="M2 14C6 12 9 9 11 5" /></svg>
            <Sparkle className="s1" color="#B85D3F" />
            <Sparkle className="s2" color="#E7D4AE" />
            <Sparkle className="s3" color="#B85D3F" />
            <Sparkle className="s4" color="#E7D4AE" />
            {STAGES.map((s, i) => (
              <img key={i} className={`gen-art ${i === stageIndex ? 'on' : ''}`} src={s.image} alt="" draggable={false} />
            ))}
          </section>

          {/* 생성 단계 + 게이지 */}
          <section className="gen-progress">
            <div className="gen-progress-row">
              <span className="gen-stage-text">{status === 'done' ? '챠카몬이 태어났어요!' : stage.text}</span>
              <span className="gen-percent">{shown}%</span>
            </div>
            <div className="gen-track">
              <div className="gen-fill" style={{ width: `${percent}%` }} />
            </div>
            <p className="gen-steps">
              {STAGES.map((s, i) => (
                <span key={s.step} className={i <= stageIndex ? 'on' : ''}>
                  {i > 0 && ' · '}{s.step}
                </span>
              ))}
            </p>
          </section>
        </>
      )}

      {/* 메모: 기다림 안내 + wagri 강아지 */}
      <section className="gen-memo">
        <span className="gen-tape" />
        <p className="gen-note">챠카몬이 탄생 중이니 조금만 기다려주세요 :)</p>
        <img className="gen-wagri" src={wagri} alt="" draggable={false} />
      </section>
    </div>
  );
}
