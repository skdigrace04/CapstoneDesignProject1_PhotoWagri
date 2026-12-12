// 캘린더 장식 스티커 (assets/cal_deco/스티커N.png)
const STICKERS = import.meta.glob('../assets/cal_deco/*.png', { eager: true, import: 'default' });
const st = (n) => STICKERS[`../assets/cal_deco/스티커${n}.png`];

// 월별 테마. top = 모아보기 방에 거는 장식 스티커 [왼쪽 큰 액자, 왼쪽 작은 액자, 오른쪽 선반]
export const MONTH_THEMES = [
  { name: 'JANUARY', concept: '눈 내리는 겨울밤', bg: '#e8eef7', paper: '#f7faff', line: '#4a5a78', title: '#3b4a68', faint: '#c4d0e4', today: '#cfdcf0', top: [st(11), st(10), st(8)], bottom: ['⛄', '❄️', '🎿'] },
  { name: 'FEBRUARY', concept: '포근한 초콜릿', bg: '#f1dcd8', paper: '#fff6f3', line: '#7a4a48', title: '#6b3c3a', faint: '#ebc9c4', today: '#f0c8c2', top: [st(29), st(36), st(2)], bottom: ['🧸', '💝', '☕'] },
  { name: 'MARCH', concept: '새싹이 돋는 이른 봄', bg: '#e3ecd2', paper: '#fbfdf3', line: '#5d6e3c', title: '#4f6130', faint: '#cfdcb0', today: '#d5e3b5', top: [st(33), st(20), st(21)], bottom: ['🌱', '🌼', '🌿'] },
  { name: 'APRIL', concept: '벚꽃 흩날리는 봄날', bg: '#f7dfe6', paper: '#fff7f9', line: '#8a5566', title: '#7a4658', faint: '#f0c9d5', today: '#f5cbd8', top: [st(21), st(20), st(42)], bottom: ['🌸', '🐝', '🌷'] },
  { name: 'MAY', concept: '푸른 초원과 꽃', bg: '#dcefd9', paper: '#f8fff5', line: '#4f7048', title: '#3f6a3a', faint: '#c2dfbc', today: '#c7e6bf', top: [st(20), st(39), st(23)], bottom: ['🌼', '🐞', '🍀'] },
  { name: 'JUNE', concept: '비 오는 초여름', bg: '#d8e8ef', paper: '#f5fbfe', line: '#4a6a7a', title: '#3a5f72', faint: '#bcd5e0', today: '#bfdbe8', top: [st(37), st(17), st(45)], bottom: ['🐸', '🌿', '🍄'] },
  { name: 'JULY', concept: '시원한 바다', bg: '#cfeaf0', paper: '#f3fcff', line: '#3f7080', title: '#2f6a80', faint: '#b0dce6', today: '#b3e0ea', top: [st(19), st(15), st(6)], bottom: ['🐚', '🦀', '🌴'] },
  { name: 'AUGUST', concept: '쨍한 한여름', bg: '#f8e6b8', paper: '#fffbec', line: '#8a6a2a', title: '#7a5a1e', faint: '#f0d894', today: '#f5dc9c', top: [st(39), st(22), st(16)], bottom: ['🍉', '🌻', '🍦'] },
  { name: 'SEPTEMBER', concept: '단풍 드는 가을', bg: '#c9a98a', paper: '#fdf3e4', line: '#4a3426', title: '#5a4430', faint: '#e8d9bd', today: '#d9b99a', top: [st(30), st(34), st(23)], bottom: ['🍄', '🍂', '🍄'] },
  { name: 'OCTOBER', concept: '할로윈과 호박', bg: '#e8c9a0', paper: '#fff4e2', line: '#5a3a24', title: '#7a4220', faint: '#f0dcb8', today: '#eec08a', top: [st(31), st(26), st(40)], bottom: ['🎃', '👻', '🍬'] },
  { name: 'NOVEMBER', concept: '쌀쌀한 늦가을', bg: '#d4c0b0', paper: '#f8efe6', line: '#5a4538', title: '#5a4636', faint: '#e2d4c6', today: '#d8bfa8', top: [st(32), st(34), st(9)], bottom: ['🍂', '🧶', '🍵'] },
  { name: 'DECEMBER', concept: '크리스마스', bg: '#cfe0d2', paper: '#fbfff9', line: '#4a6a4e', title: '#a63a3a', faint: '#bcd4c0', today: '#e8c0bc', top: [st(40), st(4), st(5)], bottom: ['🎁', '⛄', '🎄'] },
];

export const getTheme = (month) => MONTH_THEMES[month]; // month: 0~11

// ===== 계절별 캘린더 디자인 (봄 3~5월 / 여름 6~8월 / 가을 9~11월 / 겨울 12~2월) =====
// 색은 시안(계절별 캘린더 4종)에서 뽑음. decos = 카드 둘레 스티커, 좌표는 시안 390px 기준, 카드 왼쪽 위(top) 또는 아래(bottom)에서 잰 값

// colors: bg1~3 배경 그라데이션 / card1~2 카드 / cardLine 카드 테두리 / shadow 카드 그림자 /
//         week 요일 띠·오늘 칸 / cell·cellLine 날짜 칸 / num 숫자 / lip 오늘 칸 아래 / ring 화살표·오늘 테두리 /
//         knob 토글 / ink 연도·달 이름·화살표·토글 글자
export const SEASON_THEMES = {
  spring: {
    colors: {
      bg1: '#fef2f5', bg2: '#fde8ee', bg3: '#edf2db',
      card1: '#ffe4ea', card2: '#fdeaee', cardLine: '#ecc5cc', shadow: '#f0d2d9',
      week: '#f5cfdb', cell: '#fff9f8', cellLine: '#f0d6de', num: '#835062',
      lip: '#c4809c', ring: '#daa5b9', knob: '#e8c4d1', ink: '#793b51',
    },
    decos: [
      { src: st(21), top: -24, left: 70, w: 54, rot: -8 },
      { src: st(20), top: -10, left: 126, w: 30, rot: 12 },
      { src: st(43), top: -26, left: 284, w: 66 },
      { src: st(42), bottom: -22, left: 284, w: 80 },
    ],
  },
  summer: {
    colors: {
      bg1: '#ebf8fd', bg2: '#dff3fb', bg3: '#d3f2e6',
      card1: '#dbf3f8', card2: '#e1f5f1', cardLine: '#aed7da', shadow: '#c6e2e3',
      week: '#bde7e9', cell: '#f7fdfb', cellLine: '#c8e3e5', num: '#416970',
      lip: '#6baeb7', ring: '#96c7cf', knob: '#b6dce1', ink: '#315b67',
    },
    decos: [
      { src: st(12), top: -30, left: 100, w: 64 },
      { src: st(22), top: 10, left: 166, w: 40, rot: 8 },
      { src: st(16), top: -36, left: 300, w: 30, rot: 6 },
      { src: st(18), top: -10, left: 330, w: 22, rot: 16 },
      { src: st(6), bottom: -20, left: 278, w: 74 },
      { src: st(7), bottom: 26, left: 340, w: 20 },
    ],
  },
  autumn: {
    colors: {
      bg1: '#fef4e7', bg2: '#f8e9da', bg3: '#ead2b9',
      card1: '#f5e2cb', card2: '#f8e9d7', cardLine: '#dcba9c', shadow: '#e4cdb7',
      week: '#ebd0ac', cell: '#fff9f0', cellLine: '#e8d4bd', num: '#7e5e4b',
      lip: '#a5866e', ring: '#d2ab8b', knob: '#e8c49d', ink: '#70442e',
    },
    decos: [
      { src: st(34), top: -20, left: 112, w: 50, rot: -20 },
      { src: st(32), top: 0, left: 164, w: 16, rot: 18 },
      { src: st(30), top: -40, left: 286, w: 58, rot: 10 },
      { src: st(33), bottom: -20, left: 284, w: 32, rot: -28 },
      { src: st(23), bottom: -14, left: 326, w: 26 },
    ],
  },
  winter: {
    colors: {
      bg1: '#fef9ef', bg2: '#f2f4f5', bg3: '#d6e4f3',
      card1: '#e3edf9', card2: '#ebf2fa', cardLine: '#bccddf', shadow: '#cfd9e5',
      week: '#caddf0', cell: '#fafcff', cellLine: '#d2deeb', num: '#4f677f',
      lip: '#7e9ec5', ring: '#a4bcd8', knob: '#bdcee7', ink: '#3f5672',
    },
    decos: [
      { src: st(11), top: -22, left: 126, w: 44 },
      { src: st(2), top: -16, left: 226, w: 50, rot: -6 },
      { src: st(10), top: -42, left: 288, w: 48 },
      { src: st(8), bottom: -22, left: 278, w: 44, rot: -10 },
      { src: st(45), bottom: 6, left: 334, w: 28 },
    ],
  },
};

export const getSeason = (month) =>
  month >= 2 && month <= 4 ? 'spring' : month >= 5 && month <= 7 ? 'summer' : month >= 8 && month <= 10 ? 'autumn' : 'winter';
