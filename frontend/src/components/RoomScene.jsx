import { useRef, useState } from 'react';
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

const CHAR_SIZE = 90; // 방 그림 좌표 기준 캐릭터 크기 (자리 좌표 = 발 위치). 12마리 이하일 때
const MIN_SIZE = 56; // 많이 모였을 때 최소 크기

// 바닥(러그 주변) 영역: 12마리가 넘으면 이 안에 줄을 엇갈려 고르게 펼친다
const FLOOR = { left: 32, right: 358, top: 498, bottom: 692 };

// 캐릭터마다 고정된 작은 흔들림 (매번 같은 자리, 격자 느낌 줄이기)
function jitter(id, salt) {
  let h = 2166136261 ^ salt;
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000 - 0.5; // -0.5 ~ 0.5
}

// 마릿수에 맞춰 자리와 크기 정하기
function layout(characters) {
  const n = characters.length;
  if (n <= SLOTS.length) {
    return { size: CHAR_SIZE, placed: characters.map((c, i) => ({ c, x: SLOTS[i][0], y: SLOTS[i][1] })) };
  }
  const size = Math.max(MIN_SIZE, Math.round(CHAR_SIZE * Math.sqrt(SLOTS.length / n)));
  const width = FLOOR.right - FLOOR.left;
  const cols = Math.max(4, Math.floor(width / (size * 0.82)));
  const rows = Math.ceil(n / cols);
  const rowGap = rows > 1 ? (FLOOR.bottom - FLOOR.top) / (rows - 1) : 0;
  const placed = characters.map((c, i) => {
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? n - r * cols : cols; // 마지막 줄은 남은 수만큼 가운데로
    const k = i - r * cols;
    const step = width / inRow;
    const shift = r % 2 ? step * 0.25 : -step * 0.25; // 줄마다 엇갈리게
    let x = FLOOR.left + step * (k + 0.5) + (inRow > 1 ? shift : 0) + jitter(c.id, 1) * step * 0.3;
    x = Math.min(FLOOR.right, Math.max(FLOOR.left, x));
    const y = (rows > 1 ? FLOOR.top + rowGap * r : (FLOOR.top + FLOOR.bottom) / 2) + jitter(c.id, 2) * rowGap * 0.3;
    return { c, x, y };
  });
  return { size, placed };
}

// 방 안의 챠카몬 한 마리
// onPlayStart / onPlayEnd: 통통 튀는 동안 맨 앞에 그리도록 RoomScene 에 알림
function RoomChara({ character, x, y, size = CHAR_SIZE, onPlayStart, onPlayEnd }) {
  const [playing, setPlaying] = useState(false);
  const motion = useCharacterMotion(character, 'room', playing);
  // 터치하면 진행 중이던 특수 모션을 멈추고, 통통은 항상 기본 자세로
  const play = () => {
    motion.stop();
    setPlaying(true);
    onPlayStart?.();
  };
  const endPlay = () => {
    setPlaying(false);
    onPlayEnd?.();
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
      <ellipse cx={x} cy={y + 2} rx={size * 0.28} ry={size / 15} fill="#000" opacity=".12" />
      <image
        className={`room-chara-img ${playing ? 'tap' : motion.idleClass}`}
        style={playing ? undefined : motion.idleStyle}
        href={playing ? motion.restSrc : motion.src}
        x={x - size / 2}
        y={y - size + size / 15}
        width={size}
        height={size}
        onAnimationIteration={motion.onAnimationIteration}
        onAnimationEnd={(e) => e.animationName === 'room-hop' && endPlay()}
      />
    </g>
  );
}

// characters: 이 달의 내 캐릭터 (날짜순)
export default function RoomScene({ month, characters = [] }) {
  // 통통 튀는 캐릭터: SVG 는 나중에 그린 것이 앞에 보이므로 튀는 동안 맨 뒤 순서로 그림 (자리는 그대로)
  // - 누른 순서대로 맨 앞 줄에 '추가만' 함: 이미 앞에 나온 캐릭터를 다시 옮기면 브라우저가 통통을 처음부터 다시 재생함
  // - 튀고 있는 캐릭터가 모두 끝나면 한 번에 원래 앞뒤 순서로 되돌림
  const [fronts, setFronts] = useState([]);
  const playingRef = useRef(new Set());
  const startFront = (id) => {
    playingRef.current.add(id);
    setFronts((f) => (f.includes(id) ? f : [...f, id]));
  };
  const endFront = (id) => {
    playingRef.current.delete(id);
    if (playingRef.current.size === 0) setFronts([]);
  };
  // 12마리까지는 가구 위 자리, 그보다 많으면 크기를 줄여 바닥에 고르게 펼침
  const { size, placed } = layout(characters);
  // 앞뒤 순서: 발 위치가 아래쪽(방 앞쪽)일수록 나중에 그려서 앞에 보이게 (같은 줄이면 왼쪽부터)
  const byDepth = [...placed].sort((p, q) => p.y - q.y || p.x - q.x);
  // 통통 튀는 캐릭터는 누른 순서대로 맨 앞
  const ordered = fronts.length === 0 ? byDepth : [
    ...byDepth.filter((p) => !fronts.includes(p.c.id)),
    ...fronts.map((id) => byDepth.find((p) => p.c.id === id)).filter(Boolean),
  ];

  return (
    <svg className="room-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label="이 달의 방">
      <image href={ROOM_IMAGES[getSeason(month)]} x="0" y="0" width={W} height={H} preserveAspectRatio="xMidYMid slice" />

      {/* 이 달의 챠카몬 */}
      {ordered.map(({ c, x, y }) => (
        <RoomChara
          key={c.id}
          character={c}
          x={x}
          y={y}
          size={size}
          onPlayStart={() => startFront(c.id)}
          onPlayEnd={() => endFront(c.id)}
        />
      ))}
    </svg>
  );
}
