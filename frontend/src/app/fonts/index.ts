import localFont from 'next/font/local';

// Next reads these values at build time, so they have to be written in full in each font.

const titleLatin = localFont({
  src: './title-700-latin.woff2',
  weight: '700',
  variable: '--font-title-latin',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+2010-201F, U+2022, U+2026, U+2190-2193, U+2212' }],
});

const titleJapanese = localFont({
  src: './title-700-japanese.woff2',
  weight: '700',
  variable: '--font-title-japanese',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+3000-30FF, U+4E00-9FFF, U+FF00-FFEF' }],
});

const textLatin = localFont({
  src: [
    { path: './text-500-latin.woff2', weight: '500' },
    { path: './text-700-latin.woff2', weight: '700' },
  ],
  variable: '--font-text-latin',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+2010-201F, U+2022, U+2026, U+2190-2193, U+2212' }],
});

const textJapanese = localFont({
  src: [
    { path: './text-500-japanese.woff2', weight: '500' },
    { path: './text-700-japanese.woff2', weight: '700' },
  ],
  variable: '--font-text-japanese',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+3000-30FF, U+4E00-9FFF, U+FF00-FFEF' }],
});

/** Brush letters, only for the stamp book. */
const brush = localFont({
  src: './brush-400-japanese.woff2',
  weight: '400',
  variable: '--font-brush-japanese',
  preload: false,
  adjustFontFallback: false,
});

const brushLatin = localFont({
  src: './brush-400-latin.woff2',
  weight: '400',
  variable: '--font-brush-latin',
  preload: false,
  adjustFontFallback: false,
});

export const fontVariables = [titleLatin, titleJapanese, textLatin, textJapanese, brush, brushLatin]
  .map(font => font.variable)
  .join(' ');
