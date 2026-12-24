/** One or two letters for a person without a picture: "Hana Mori" gives HM, and 森 花 gives 森. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const [first] = [...words[0]];
  if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(first)) return first;
  const last = words.length > 1 ? [...words[words.length - 1]][0] : '';
  return (first + last).toUpperCase();
}
