export function nextReviewLabel(days: number): string {
  return days <= 1 ? 'Tomorrow' : `In ${days} days`;
}
