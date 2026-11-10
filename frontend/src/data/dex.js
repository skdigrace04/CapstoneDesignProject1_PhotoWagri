// 도감·교환용 더미 데이터. 백엔드 연동 전까지 사용한다.
import { CHARACTERS } from './records.js';

const EXTRA_CHARACTERS = [
  { id: 'bear', emoji: '🐻', name: '솜털곰', desc: '솜사탕 같은 털을 가진 곰' },
  { id: 'frog', emoji: '🐸', name: '이슬개구리', desc: '아침 이슬을 모으는 개구리' },
  { id: 'panda', emoji: '🐼', name: '대나무판다', desc: '대나무 숲에서 낮잠 자는 판다' },
  { id: 'penguin', emoji: '🐧', name: '눈송이펭귄', desc: '눈송이 모자를 쓴 펭귄' },
  { id: 'lion', emoji: '🦁', name: '햇살사자', desc: '갈기가 햇살처럼 빛나는 사자' },
  { id: 'koala', emoji: '🐨', name: '유칼립코알라', desc: '유칼립투스 향이 나는 코알라' },
];

// 도감에 등록되는 전체 캐릭터
export const CATALOG = [...CHARACTERS, ...EXTRA_CHARACTERS];

export const getCharacter = (id) => CATALOG.find((c) => c.id === id);

// 내가 처음부터 가진 캐릭터 (캘린더 더미 기록에 나오는 캐릭터)
export const INITIAL_OWNED = CHARACTERS.map((c) => c.id);

// 다른 사용자가 보유한 캐릭터 (교환 탐색용)
export const OTHER_HOLDINGS = [
  { id: 'h1', owner: '하늘', characterId: 'bear' },
  { id: 'h2', owner: '보리', characterId: 'bear' },
  { id: 'h3', owner: '보리', characterId: 'frog' },
  { id: 'h4', owner: '나무', characterId: 'panda' },
  { id: 'h5', owner: '하늘', characterId: 'penguin' },
  { id: 'h6', owner: '콩이', characterId: 'lion' },
  { id: 'h7', owner: '콩이', characterId: 'koala' },
  { id: 'h8', owner: '나무', characterId: 'fox' },
];

// 받은 교환 요청: from이 offerId를 줄 테니 내 wantId를 달라는 요청
export const INITIAL_RECEIVED = [
  { id: 'r1', from: '하늘', offerId: 'penguin', wantId: 'star-cat', message: '이 캐릭터 꼭 갖고 싶어요!' },
  { id: 'r2', from: '콩이', offerId: 'lion', wantId: 'owl', message: '' },
];

export const INITIAL_HISTORY = [
  { id: 'x0', kind: '교환 완료', partner: '보리', partnerChar: 'fox', myChar: 'rabbit', date: '2026.10.20' },
];

// 캐릭터 상세 화면용 더미 정보: 영문 이름, 희귀도(★), 성격, 키워드
const DETAIL_EXTRA = {
  'sprout-dog': { en: 'SPROUT', rarity: 1, personality: '느긋하고 다정한', keywords: ['햇살', '가을 산책', '따뜻한 커피'] },
  'star-cat': { en: 'STARRY', rarity: 2, personality: '조용하고 호기심 많은', keywords: ['밤하늘', '별', '야식'] },
  'petal-turtle': { en: 'PETAL', rarity: 1, personality: '여유롭고 꾸준한', keywords: ['꽃길', '봄바람', '낮잠'] },
  fox: { en: 'SUNSET', rarity: 2, personality: '영리하고 장난기 있는', keywords: ['노을', '퇴근길', '간식'] },
  rabbit: { en: 'CLOUDY', rarity: 1, personality: '보송보송 순한', keywords: ['구름', '산책', '솜사탕'] },
  owl: { en: 'MOONLY', rarity: 3, personality: '차분하고 지혜로운', keywords: ['달빛', '독서', '새벽'] },
  bear: { en: 'FLUFFY', rarity: 1, personality: '포근하고 듬직한', keywords: ['담요', '핫초코', '겨울'] },
  frog: { en: 'DEWY', rarity: 2, personality: '촉촉하고 밝은', keywords: ['빗소리', '우산', '아침 이슬'] },
  panda: { en: 'BAMBOO', rarity: 1, personality: '느긋하고 먹보인', keywords: ['대나무', '낮잠', '간식'] },
  penguin: { en: 'SNOWY', rarity: 2, personality: '씩씩하고 부지런한', keywords: ['눈', '겨울 바다', '목도리'] },
  lion: { en: 'SUNNY', rarity: 3, personality: '당당하고 따뜻한', keywords: ['햇살', '여름', '피크닉'] },
  koala: { en: 'EUCA', rarity: 1, personality: '졸리고 평화로운', keywords: ['유칼립투스', '낮잠', '허브차'] },
};

export const getDetailExtra = (id) =>
  DETAIL_EXTRA[id] ?? { en: '', rarity: 1, personality: '', keywords: [] };
