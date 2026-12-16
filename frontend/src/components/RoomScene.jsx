import { useState } from 'react';
import useCharacterMotion from '../hooks/useCharacterMotion.js';

import { getSeason } from '../data/themes.js';
import springRoom from '../assets/rooms/spring.webp';
import summerRoom from '../assets/rooms/summer.webp';
import autumnRoom from '../assets/rooms/autumn.webp';
import winterRoom from '../assets/rooms/winter.webp';

// 모아보기 화면의 방 그림: 계절별 일러스트 (봄 3~5월 / 여름 6~8월 / 가을 9~11월 / 겨울 12~2월)
// 이 달에 모은 챠카몬은 방 안의 자리(SLOTS)에 하나씩 놓인다.
// 챠카몬은 실제 캐릭터 이미지 + 기본 모션(숨쉬기/살랑살랑), 모션(GIF)이 있으면 몇 초마다 무작위 모션, 터치하면 통통 (상세페이지는 도감에서)

const ROOM_IMAGES = { spring: springRoom, summer: summerRoom, autumn: autumnRoom, winter: winterRoom };

// 그림 좌표 (390×845, 일러스트 전체). 화면 비율에 따라 위아래가 조금 잘릴 수 있음
const W = 390;
const H = 845;

// 챠카몬이 놓이는 자리 = 발 위치 (러그·빈백·소파·탁자 위, 아래쪽 토글 바에 가리지 않는 범위)
const SLOTS = [
  [178, 640], // 러그 가운데
  [306, 566], // 빈백 위
  [92, 610], // 러그 왼쪽
  [100, 482], // 소파 위
  [262, 668], // 러그 앞 오른쪽
  [182, 494], // 탁자 위
  [350, 482], // 서랍장 앞
  [40, 690], // 왼쪽 앞 바닥
  [338, 662], // 러그 오른쪽
  [245, 590], // 탁자 앞
  [128, 690], // 러그 앞 왼쪽
  [30, 560], // 러그 왼쪽 끝
];

const CHAR_SIZE = 78; // 방 그림 좌표 기준 캐릭터 크기 (자리 좌표 = 발 위치)

// 방 안의 챠카몬 한 마리
function RoomChara({ character, x, y }) {
  const [playing, setPlaying] = useState(false);
  const motion = useCharacterMotion(character, 'room', playing);
  // 터치하면 진행 중이던 특수 모션을 멈추고, 통통은 항상 기본 자세로
  const play = () => {
    motion.stop();
    setPlaying(true);
  };
  return (
    <g
      className={`room-chara ${playing ? 'is-playing' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`${character.name}`}
      onClick={play}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && play()}
    >
      <ellipse cx={x} cy={y + 2} rx="22" ry="5" fill="#000" opacity=".12" />
      <image
        className={`room-chara-img ${playing ? 'tap' : motion.idleClass}`}
        style={playing ? undefined : motion.idleStyle}
        href={playing ? motion.restSrc : motion.src}
        x={x - CHAR_SIZE / 2}
        y={y - CHAR_SIZE + 6}
        width={CHAR_SIZE}
        height={CHAR_SIZE}
        onAnimationIteration={motion.onAnimationIteration}
        onAnimationEnd={(e) => e.animationName === 'room-hop' && setPlaying(false)}
      />
    </g>
  );
}

// characters: 이 달의 내 캐릭터 (날짜순)
export default function RoomScene({ month, characters = [] }) {
  return (
    <svg className="room-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label="이 달의 방">
      <image href={ROOM_IMAGES[getSeason(month)]} x="0" y="0" width={W} height={H} preserveAspectRatio="xMidYMid slice" />

      {/* 이 달의 챠카몬 */}
      {characters.map((c, i) => {
        const [x, y] = SLOTS[i % SLOTS.length];
        const lap = Math.floor(i / SLOTS.length); // 자리가 모자라면 살짝 옆으로
        return <RoomChara key={c.id} character={c} x={x + lap * 18} y={y} />;
      })}
    </svg>
  );
}
