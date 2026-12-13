type SearchField = string | number | null | undefined;
type SearchValue = string | readonly SearchField[];

const normalize = (value: string) => value.normalize("NFKC").toLowerCase();
const initial = /[\u1100-\u1112]/u;

export function createSearchMatcher(query: string): (value: SearchValue) => boolean {
  // NFKC maps both ㄱ and ᄀ to the same leading consonant.
  const term = normalize(query).trim();
  if (!term) return () => true;
  if (!initial.test(term)) {
    return (value) => normalize(typeof value === "string" ? value : value.join(" ")).includes(term);
  }

  // Each of the 19 initials has 21 vowels × 28 final-consonant combinations.
  const block = 21 * 28;
  const pattern = Array.from(term.replace(/\s+/gu, ""), (char) => {
    if (!initial.test(char)) return char.replace(/[.*+?^$()|[\]{}\\]/gu, "\\$&");
    const first = 0xac00 + (char.charCodeAt(0) - 0x1100) * block;
    const start = String.fromCharCode(first);
    const end = String.fromCharCode(first + block - 1);
    return `[${char}${start}-${end}]`;
  }).join("");
  const regex = new RegExp(pattern, "u");
  const matchesField = (field: SearchField) =>
    field != null && regex.test(normalize(String(field)).replace(/\s+/gu, ""));

  // Ignore spaces in names, but don't combine initials from unrelated fields.
  return (value) => typeof value === "string" ? matchesField(value) : value.some(matchesField);
}
