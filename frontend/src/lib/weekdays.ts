const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const PLACES = ['', '十', '百', '千'];

/** Numbers from 1 to 9999, like 二十三. One is not written before 十, 百 and 千. */
export function kanjiNumber(value: number): string {
  return [...String(value)]
    .reverse()
    .map((digit, place) => {
      if (digit === '0') return '';
      return (digit === '1' && place > 0 ? '' : DIGITS[Number(digit)]) + PLACES[place];
    })
    .reverse()
    .join('');
}

/** Like 令和八年十二月二十三日. The Reiwa era started in 2019. */
export function japaneseDate(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  const reiwa = year - 2018;
  return `令和${reiwa === 1 ? '元' : kanjiNumber(reiwa)}年${kanjiNumber(month)}月${kanjiNumber(date)}日`;
}

/** From Monday. */
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const JAPANESE_WEEKDAYS = [
  { kanji: '月', reading: 'getsuyōbi', meaning: 'the moon' },
  { kanji: '火', reading: 'kayōbi', meaning: 'fire' },
  { kanji: '水', reading: 'suiyōbi', meaning: 'water' },
  { kanji: '木', reading: 'mokuyōbi', meaning: 'trees' },
  { kanji: '金', reading: 'kin’yōbi', meaning: 'gold' },
  { kanji: '土', reading: 'doyōbi', meaning: 'the earth' },
  { kanji: '日', reading: 'nichiyōbi', meaning: 'the sun' },
];

export const ENGLISH_WEEKDAY_FACTS = [
  'Monday means the day of the moon.',
  'Tuesday is named after Tiw, an old god of war.',
  'The first d in Wednesday is silent.',
  'Thursday is the day of Thor, the god of thunder.',
  'Friday is named after Frigg, a goddess of the north.',
  'Saturday is named after the planet Saturn.',
  'Sunday means the day of the sun.',
];
