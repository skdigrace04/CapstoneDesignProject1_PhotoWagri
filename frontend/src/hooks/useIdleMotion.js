import { useMemo, useState } from 'react';

// 가만히 있을 때의 기본 모션: 숨쉬기 / 살랑살랑을 무작위로 번갈아 재생
// - 두 모션 모두 시작·끝 자세가 같아서(제자리) 한 번 끝날 때마다 바꿔도 끊기지 않음
// - 첫 시작만 캐릭터마다 조금씩 늦춰서 다 같이 똑같이 움직이지 않게
// 사용: const idle = useIdleMotion(); <img className={idle.className} style={idle.style} onAnimationIteration={idle.onAnimationIteration} />
const MOTIONS = ['idle-breathe', 'idle-sway'];

export default function useIdleMotion() {
  const [motion, setMotion] = useState(() => MOTIONS[Math.floor(Math.random() * MOTIONS.length)]);
  const [started, setStarted] = useState(false);
  const firstDelay = useMemo(() => `${(Math.random() * 1.5).toFixed(2)}s`, []);

  const onAnimationIteration = (e) => {
    if (!e.animationName.startsWith('room-breathe') && !e.animationName.startsWith('room-sway')) return;
    setStarted(true);
    // 한 번 끝날 때마다 절반 확률로 다른 모션으로
    if (Math.random() < 0.5) setMotion((m) => (m === MOTIONS[0] ? MOTIONS[1] : MOTIONS[0]));
  };

  return {
    className: motion,
    style: { animationDelay: started ? '0s' : firstDelay },
    onAnimationIteration,
  };
}
