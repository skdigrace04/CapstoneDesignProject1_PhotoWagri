// 월별 테마. 일러스트 원본이 생기면 deco/title 이미지를 교체한다.
export const MONTH_THEMES = [
  { name: 'JANUARY', concept: '눈 내리는 겨울밤', bg: '#e8eef7', paper: '#f7faff', line: '#4a5a78', title: '#3b4a68', faint: '#c4d0e4', today: '#cfdcf0', top: ['❄️', '⛄', '❄️', '🧣'], bottom: ['⛄', '❄️', '🎿'] },
  { name: 'FEBRUARY', concept: '포근한 초콜릿', bg: '#f1dcd8', paper: '#fff6f3', line: '#7a4a48', title: '#6b3c3a', faint: '#ebc9c4', today: '#f0c8c2', top: ['🍫', '💝', '🍫', '💌'], bottom: ['🧸', '💝', '☕'] },
  { name: 'MARCH', concept: '새싹이 돋는 이른 봄', bg: '#e3ecd2', paper: '#fbfdf3', line: '#5d6e3c', title: '#4f6130', faint: '#cfdcb0', today: '#d5e3b5', top: ['🌱', '🌿', '🌱', '🐛'], bottom: ['🌱', '🌼', '🌿'] },
  { name: 'APRIL', concept: '벚꽃 흩날리는 봄날', bg: '#f7dfe6', paper: '#fff7f9', line: '#8a5566', title: '#7a4658', faint: '#f0c9d5', today: '#f5cbd8', top: ['🌸', '🌸', '🦋', '🌸'], bottom: ['🌸', '🐝', '🌷'] },
  { name: 'MAY', concept: '푸른 초원과 꽃', bg: '#dcefd9', paper: '#f8fff5', line: '#4f7048', title: '#3f6a3a', faint: '#c2dfbc', today: '#c7e6bf', top: ['🌻', '🌼', '🐞', '🌷'], bottom: ['🌼', '🐞', '🍀'] },
  { name: 'JUNE', concept: '비 오는 초여름', bg: '#d8e8ef', paper: '#f5fbfe', line: '#4a6a7a', title: '#3a5f72', faint: '#bcd5e0', today: '#bfdbe8', top: ['☔', '🌧️', '🐸', '💧'], bottom: ['🐸', '🌿', '🍄'] },
  { name: 'JULY', concept: '시원한 바다', bg: '#cfeaf0', paper: '#f3fcff', line: '#3f7080', title: '#2f6a80', faint: '#b0dce6', today: '#b3e0ea', top: ['🌊', '🐚', '☀️', '🏖️'], bottom: ['🐚', '🦀', '🌴'] },
  { name: 'AUGUST', concept: '쨍한 한여름', bg: '#f8e6b8', paper: '#fffbec', line: '#8a6a2a', title: '#7a5a1e', faint: '#f0d894', today: '#f5dc9c', top: ['🌞', '🍉', '🌻', '🍦'], bottom: ['🍉', '🌻', '🍦'] },
  { name: 'SEPTEMBER', concept: '단풍 드는 가을', bg: '#c9a98a', paper: '#fdf3e4', line: '#4a3426', title: '#5a4430', faint: '#e8d9bd', today: '#d9b99a', top: ['🍁', '🍂', '🌰', '🍁'], bottom: ['🍄', '🍂', '🍄'] },
  { name: 'OCTOBER', concept: '할로윈과 호박', bg: '#e8c9a0', paper: '#fff4e2', line: '#5a3a24', title: '#7a4220', faint: '#f0dcb8', today: '#eec08a', top: ['🎃', '🦇', '🕸️', '🎃'], bottom: ['🎃', '👻', '🍬'] },
  { name: 'NOVEMBER', concept: '쌀쌀한 늦가을', bg: '#d4c0b0', paper: '#f8efe6', line: '#5a4538', title: '#5a4636', faint: '#e2d4c6', today: '#d8bfa8', top: ['🍂', '🧤', '🍂', '🌰'], bottom: ['🍂', '🧶', '🍵'] },
  { name: 'DECEMBER', concept: '크리스마스', bg: '#cfe0d2', paper: '#fbfff9', line: '#4a6a4e', title: '#a63a3a', faint: '#bcd4c0', today: '#e8c0bc', top: ['🎄', '⭐', '🎁', '🔔'], bottom: ['🎁', '⛄', '🎄'] },
];

export const getTheme = (month) => MONTH_THEMES[month]; // month: 0~11
