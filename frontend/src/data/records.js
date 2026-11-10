// 더미 기록 데이터. 백엔드/AI 연동 전까지 사용한다.
export const CHARACTERS = [
  { id: 'sprout-dog', emoji: '🐶', name: '새싹멍', desc: '머리에 새싹이 자라는 포근한 강아지' },
  { id: 'star-cat', emoji: '🐱', name: '별밤냥', desc: '밤하늘 무늬를 가진 검은 고양이' },
  { id: 'petal-turtle', emoji: '🐢', name: '꽃잎거북', desc: '등에 꽃잎을 얹은 느긋한 거북이' },
  { id: 'fox', emoji: '🦊', name: '노을여우', desc: '해질녘 색을 닮은 여우' },
  { id: 'rabbit', emoji: '🐰', name: '구름토끼', desc: '구름처럼 보송한 토끼' },
  { id: 'owl', emoji: '🦉', name: '달빛부엉', desc: '달빛을 모으는 부엉이' },
];

const pad = (n) => String(n).padStart(2, '0');
export const dateKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

// 월별로 항상 같은 결과가 나오는 간단한 의사 난수
const seeded = (seed) => () => {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
};

const NOTES = ['오늘은 산책했다', '맛있는 걸 먹었다', '친구를 만났다', '비가 와서 집에 있었다', '새로운 카페에 갔다'];

export function getMonthRecords(year, month) {
  const rand = seeded(year * 100 + month + 7);
  const days = new Date(year, month + 1, 0).getDate();
  const records = {};
  for (let d = 1; d <= days; d++) {
    if (rand() < 0.14) {
      const character = CHARACTERS[Math.floor(rand() * CHARACTERS.length)];
      records[dateKey(year, month, d)] = {
        character,
        note: NOTES[Math.floor(rand() * NOTES.length)],
      };
    }
  }
  return records;
}

// 도감용: 이 캐릭터가 처음 태어난 기록(최근 24개월 중 가장 오래된 것)을 찾는다. 없으면 null.
export function findCharacterRecord(characterId, months = 24) {
  const now = new Date();
  for (let k = months - 1; k >= 0; k--) {
    const base = new Date(now.getFullYear(), now.getMonth() - k, 1);
    const year = base.getFullYear();
    const month = base.getMonth();
    const hit = Object.entries(getMonthRecords(year, month))
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .find(([, rec]) => rec.character.id === characterId);
    if (hit) return { date: new Date(year, month, Number(hit[0].slice(8))), note: hit[1].note };
  }
  return null;
}
