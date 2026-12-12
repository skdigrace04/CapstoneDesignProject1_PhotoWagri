import { useState } from 'react';
import useCharacterMotion from '../hooks/useCharacterMotion.js';

// 모아보기 화면의 월별 방 그림 (임시 일러스트).
// 실제 일러스트가 생기면 이 컴포넌트를 이미지로 교체하면 된다.
// 이 달에 모은 챠카몬은 방 안의 자리(SLOTS)에 하나씩 놓인다.
// 챠카몬은 실제 캐릭터 이미지 + 기본 모션(숨쉬기/살랑살랑), 모션(GIF)이 있으면 몇 초마다 무작위 모션, 터치하면 통통 (상세페이지는 도감에서)

// 월별 방 색 + 창밖 풍경(view)
const ROOMS = [
  { wall: '#eef2f8', dot: '#d5deec', side: '#dde5f1', floor: '#b89a7e', rug: '#fbfdff', sofa: '#9fb6d8', sofaShade: '#7f98bf', cushion: '#f4f7fc', bean: '#c9d6ec', sky: '#bcd0ea', hill: '#f4f8ff', view: 'snow' },
  { wall: '#fbefec', dot: '#f0d6d0', side: '#f3e0db', floor: '#a8775f', rug: '#fff8f5', sofa: '#e7a3a3', sofaShade: '#c98484', cushion: '#ffffff', bean: '#c9876a', sky: '#f6d7dc', hill: '#f9eef0', view: 'hearts' },
  { wall: '#f6f8ec', dot: '#dfe6c8', side: '#e9eed8', floor: '#c2a27e', rug: '#fcfdf5', sofa: '#b9cf8f', sofaShade: '#98b06f', cushion: '#f7e9a8', bean: '#e6d98f', sky: '#d8ebf5', hill: '#b5d58a', view: 'sprout' },
  { wall: '#fdf1f4', dot: '#f3d3dd', side: '#f6e1e7', floor: '#c39b7f', rug: '#fff9fb', sofa: '#f2b3c4', sofaShade: '#d891a6', cushion: '#fff4c8', bean: '#f7c9d6', sky: '#dcecf8', hill: '#bfe0a0', view: 'petals' },
  { wall: '#f3faef', dot: '#d4e8cc', side: '#e5f1e0', floor: '#c49a72', rug: '#fffdf3', sofa: '#9fd09a', sofaShade: '#7fb37a', cushion: '#ffe28a', bean: '#ffd36e', sky: '#cfe9fb', hill: '#9fd47f', view: 'sun' },
  { wall: '#eef5f8', dot: '#cfe0e8', side: '#e0ebf1', floor: '#a88f78', rug: '#f9fcfd', sofa: '#8fb7c9', sofaShade: '#7099ad', cushion: '#d6ecc3', bean: '#b9d98f', sky: '#aebfcc', hill: '#8db87a', view: 'rain' },
  { wall: '#eef9fb', dot: '#c9e8ee', side: '#dcf0f4', floor: '#d2b48e', rug: '#fffdf6', sofa: '#7fc6d4', sofaShade: '#5ea8b8', cushion: '#fff1c4', bean: '#ffcf8a', sky: '#a9dcf5', hill: '#4fb3d6', view: 'sea' },
  { wall: '#fffaea', dot: '#f2e2b0', side: '#f8efcf', floor: '#c99a64', rug: '#fffdf4', sofa: '#ffcf6e', sofaShade: '#eaa94a', cushion: '#ff9f7a', bean: '#ffb85c', sky: '#9fd8f6', hill: '#8fcf6a', view: 'sun' },
  { wall: '#fdf6e9', dot: '#eedcc0', side: '#f5e9d4', floor: '#b98457', rug: '#fffaf0', sofa: '#f9b85c', sofaShade: '#e09a3e', cushion: '#f2a074', bean: '#f6b35a', sky: '#cfe8f5', hill: '#a9cf73', view: 'sun' },
  { wall: '#fbf0e0', dot: '#ecd2ae', side: '#f3e2c8', floor: '#9e6b45', rug: '#fff6e8', sofa: '#e48a4a', sofaShade: '#c16f33', cushion: '#9a7ab0', bean: '#f29a3c', sky: '#f4cf9a', hill: '#c98a3e', view: 'leaves' },
  { wall: '#f5ede4', dot: '#e1d1c0', side: '#ebdfd2', floor: '#8f6c52', rug: '#fbf6f0', sofa: '#b8916f', sofaShade: '#9a7556', cushion: '#d9c3a3', bean: '#c79a6b', sky: '#d9d3cc', hill: '#b59a72', view: 'leaves' },
  { wall: '#f4faf4', dot: '#d7e8d9', side: '#e6f1e7', floor: '#a7795a', rug: '#fffefb', sofa: '#c85a5a', sofaShade: '#a64646', cushion: '#ffffff', bean: '#7fa889', sky: '#c4d6e6', hill: '#f6fbff', view: 'snow' },
];

// 창밖 날씨 입자 위치 (창 안쪽 좌표, 고정값)
const PARTICLES = [
  [210, 132], [238, 150], [290, 128], [318, 146], [224, 176], [252, 190],
  [300, 170], [322, 196], [212, 220], [276, 214], [244, 240], [306, 236], [228, 262], [290, 262],
];

// 챠카몬이 놓이는 자리 (아래쪽 토글 바에 가리지 않는 범위)
const SLOTS = [
  [200, 560], [138, 578], [302, 518], [64, 392], [252, 596], [86, 604],
  [222, 288], [356, 318], [168, 532], [322, 596], [36, 560], [298, 288],
];

const FRAME = '#8a5a3a';
const WOOD = '#6b4a33';

function WindowView({ room, id }) {
  const { view, sky, hill } = room;
  return (
    <g clipPath={`url(#${id}-pane)`}>
      <rect x="200" y="120" width="130" height="170" fill={sky} />
      {(view === 'sun' || view === 'sea') && (
        <>
          <circle cx="232" cy="152" r="22" fill="#fff6c8" opacity=".6" />
          <circle cx="232" cy="152" r="13" fill="#ffe27a" />
        </>
      )}
      {view === 'sea' ? (
        <>
          <rect x="200" y="222" width="130" height="70" fill={hill} />
          <path d="M200 236 q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0" stroke="#fff" strokeWidth="2" fill="none" opacity=".7" />
          <path d="M200 268 l130 -18 v40 h-130z" fill="#f3dfb0" />
        </>
      ) : (
        <>
          <path d="M200 250 q50 -50 90 -18 q24 -20 40 -4 v62 h-130z" fill={hill} />
          <path d="M200 270 q60 -36 130 -6 v26 h-130z" fill={hill} opacity=".75" style={{ filter: 'brightness(.94)' }} />
        </>
      )}
      {view === 'snow' && PARTICLES.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 2.2 : 3} fill="#fff" />)}
      {view === 'rain' && PARTICLES.map(([x, y], i) => <line key={i} x1={x} y1={y - 6} x2={x - 3} y2={y + 6} stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />)}
      {view === 'petals' && PARTICLES.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3.4" ry="2" fill="#f7b6c8" transform={`rotate(${i * 37} ${x} ${y})`} />)}
      {view === 'leaves' && PARTICLES.slice(0, 10).map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="4" ry="2.2" fill={i % 2 ? '#e0762f' : '#c9452e'} transform={`rotate(${i * 53} ${x} ${y})`} />)}
      {view === 'hearts' && PARTICLES.slice(0, 7).map(([x, y], i) => <text key={i} x={x} y={y} fontSize="10" fill="#f08aa0" textAnchor="middle">♥</text>)}
      {view === 'sprout' && [[214, 262], [246, 250], [284, 244], [314, 256]].map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x - 3} cy={y} rx="4" ry="2.4" fill="#5f9a3e" transform={`rotate(-30 ${x - 3} ${y})`} />
          <ellipse cx={x + 3} cy={y} rx="4" ry="2.4" fill="#76b350" transform={`rotate(30 ${x + 3} ${y})`} />
        </g>
      ))}
    </g>
  );
}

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
export default function RoomScene({ month, decos = [], characters = [] }) {
  const room = ROOMS[month];
  const id = `room-${month}`;

  return (
    <svg className="room-svg" viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice" role="img" aria-label="이 달의 방">
      <defs>
        <pattern id={`${id}-dots`} width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="11" cy="11" r="1.4" fill={room.dot} />
        </pattern>
        <clipPath id={`${id}-pane`}>
          <rect x="200" y="120" width="130" height="170" />
        </clipPath>
      </defs>

      {/* 벽 */}
      <rect width="390" height="430" fill={room.wall} />
      <rect width="390" height="430" fill={`url(#${id}-dots)`} />
      <polygon points="0,0 70,30 70,428 0,472" fill={room.side} />
      <polygon points="0,0 70,30 70,428 0,472" fill={`url(#${id}-dots)`} opacity=".7" />

      {/* 바닥 */}
      <polygon points="0,472 70,428 390,428 390,700 0,700" fill={room.floor} />
      {[470, 520, 585, 660].map((y) => (
        <line key={y} x1="0" y1={y} x2="390" y2={y} stroke="#000" strokeOpacity=".09" strokeWidth="2" />
      ))}
      {[[120, 470, 520], [260, 428, 470], [60, 520, 585], [320, 520, 585], [190, 585, 660]].map(([x, y1, y2], i) => (
        <line key={i} x1={x} y1={y1} x2={x} y2={y2} stroke="#000" strokeOpacity=".08" strokeWidth="2" />
      ))}
      <rect x="70" y="422" width="320" height="8" fill="#000" opacity=".06" />

      {/* 왼쪽 벽 포스터 (그 달 장식 스티커) */}
      <polygon points="24,154 62,165 62,232 24,224" fill={room.sofa} opacity=".85" stroke="#fff" strokeWidth="3" />
      {decos[0] && <image href={decos[0]} x="27" y="176" width="32" height="34" />}
      <polygon points="36,86 62,93 62,132 36,127" fill={room.cushion} stroke={room.sofaShade} strokeWidth="2" />
      {decos[1] && <image href={decos[1]} x="39" y="98" width="21" height="24" />}

      {/* 창문 */}
      <rect x="190" y="110" width="150" height="190" rx="4" fill={FRAME} />
      <WindowView room={room} id={id} />
      <rect x="262" y="120" width="6" height="170" fill={FRAME} />
      <rect x="200" y="202" width="130" height="6" fill={FRAME} />
      <rect x="182" y="296" width="166" height="12" rx="3" fill={FRAME} />
      {/* 창으로 들어오는 빛 */}
      <polygon points="200,308 330,308 330,700 110,700" fill="#fff" opacity=".16" />

      {/* 오른쪽 선반 + 서랍장 */}
      <rect x="332" y="240" width="58" height="8" rx="2" fill={WOOD} />
      {decos[2] && <image href={decos[2]} x="333" y="204" width="44" height="36" preserveAspectRatio="xMidYMax meet" />}
      <rect x="318" y="336" width="80" height="94" rx="4" fill={WOOD} />
      <rect x="314" y="330" width="80" height="10" rx="3" fill="#5a3c28" />
      <line x1="318" y1="384" x2="398" y2="384" stroke="#000" strokeOpacity=".2" strokeWidth="2" />
      <circle cx="336" cy="362" r="2.5" fill="#d9b48a" />
      <circle cx="336" cy="408" r="2.5" fill="#d9b48a" />

      {/* 화분 (소파 뒤) */}
      <g>
        <ellipse cx="128" cy="318" rx="12" ry="32" fill="#7fb36a" transform="rotate(-28 128 318)" />
        <ellipse cx="160" cy="312" rx="12" ry="32" fill="#6aa05a" transform="rotate(24 160 312)" />
        <ellipse cx="144" cy="300" rx="11" ry="30" fill="#8cc275" />
        <ellipse cx="116" cy="350" rx="10" ry="24" fill="#6aa05a" transform="rotate(-60 116 350)" />
        <path d="M124 350 h40 l-5 48 h-30z" fill="#7a5038" />
      </g>

      {/* 소파 */}
      <rect x="-20" y="356" width="130" height="80" rx="26" fill={room.sofaShade} />
      <rect x="-20" y="400" width="150" height="92" rx="26" fill={room.sofa} />
      <rect x="96" y="398" width="42" height="94" rx="18" fill={room.sofaShade} />
      <ellipse cx="62" cy="404" rx="34" ry="13" fill={room.cushion} />

      {/* 러그 */}
      <ellipse cx="226" cy="596" rx="222" ry="104" fill={room.rug} />
      <ellipse cx="226" cy="596" rx="200" ry="88" fill="none" stroke="#000" strokeOpacity=".05" strokeWidth="3" />

      {/* 빈백 */}
      <ellipse cx="302" cy="592" rx="58" ry="10" fill="#000" opacity=".08" />
      <ellipse cx="302" cy="558" rx="60" ry="40" fill={room.bean} />
      <ellipse cx="290" cy="544" rx="28" ry="12" fill="#fff" opacity=".25" />

      {/* 이 달의 챠카몬 */}
      {characters.map((c, i) => {
        const [x, y] = SLOTS[i % SLOTS.length];
        const lap = Math.floor(i / SLOTS.length); // 자리가 모자라면 살짝 옆으로
        return <RoomChara key={c.id} character={c} x={x + lap * 18} y={y} />;
      })}
    </svg>
  );
}
