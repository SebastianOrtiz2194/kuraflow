const COURSE_CHARACTERS: Record<string, string> = { ja: 'あ', en: 'A' };

/** One character of the language that the course teaches. A flag stands for a country, not for a language. */
export function courseCharacter(languageCode: string): string {
  return COURSE_CHARACTERS[languageCode] ?? languageCode.toUpperCase();
}
