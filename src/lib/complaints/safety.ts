/** Daftar kata bahaya dari PRD bab 12.3. Server tetap penentu urgensi. */
const DANGER_WORDS = [
  "percikan",
  "asap",
  "terbakar",
  "bau gas",
  "kesetrum",
  "korsleting",
  "spark",
  "smoke",
  "gas smell",
];

export function mentionsDanger(text: string) {
  const normalized = text.toLowerCase();
  return DANGER_WORDS.some((word) => normalized.includes(word));
}
