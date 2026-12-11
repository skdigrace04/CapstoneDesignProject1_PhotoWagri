// 내가 만든 캐릭터(서버 데이터) 관련 도우미
// 캐릭터 형태: { id, image, name, nameEn, description, personality, keywords[], rarity, note, date: 'YYYY-MM-DD', photos[] }

const pad = (n) => String(n).padStart(2, '0');

// Date → 'YYYY-MM-DD' (캘린더 dateKey 와 같은 형식)
export const toDateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// 'YYYY-MM-DD' → Date (시간대 영향 없이 로컬 날짜로)
export const parseDateKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

// 날짜 → 캐릭터 (하루 1개)
export const byDate = (characters) => Object.fromEntries(characters.map((c) => [c.date, c]));

// 특정 달(month: 0~11)의 캐릭터만
export const inMonth = (characters, year, month) => {
  const prefix = `${year}-${pad(month + 1)}-`;
  return characters.filter((c) => c.date.startsWith(prefix));
};

// 도감 정렬 (나중에 정렬 버튼에서 사용): date | name | rarity
export const SORTS = {
  date: (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id),
  name: (a, b) => a.name.localeCompare(b.name, 'ko'),
  rarity: (a, b) => b.rarity - a.rarity || (a.date < b.date ? -1 : 1),
};

export const sortCharacters = (characters, sort = 'date') => [...characters].sort(SORTS[sort] ?? SORTS.date);

// CharacterDetail 에 넘길 기록 정보
export const toRecord = (c) => ({ date: parseDateKey(c.date), note: c.note, photos: c.photos });
