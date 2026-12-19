/**
 * Deduplicate and normalize episode labels from any provider (KKPhim, NguonC, history DB).
 * Prevents duplicated prefixes like "Tập Tập 01" (including NFD Unicode or missing spaces).
 */
export function cleanEpisodeText(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .normalize('NFC')
    .replace(/\u00a0/g, ' ')
    .replace(/^(?:(?:t[aậâă]p)\s+){2,}/i, 'Tập ')
    .trim();
}

export function stripEpisodePrefix(value) {
  const raw = cleanEpisodeText(value);
  return raw
    .replace(/^(?:(?:t[aậâă]p|ep\.?|episode)\s*[:\-–.]?\s*)+/i, '')
    .trim() || raw;
}

export function formatEpisodeRange(startName, endName, { withPrefix = true } = {}) {
  const start = stripEpisodePrefix(startName);
  const end = stripEpisodePrefix(endName);
  if (!start && !end) return '';
  const range = !end || start === end ? start : `${start} – ${end}`;
  return withPrefix ? `Tập ${range}` : range;
}

export function formatEpisodeLabel(name, { fullLabel = 'FULL' } = {}) {
  const raw = cleanEpisodeText(name);
  if (!raw || /^full$/i.test(raw)) return fullLabel;

  const stripped = stripEpisodePrefix(raw);
  if (!stripped) return raw;
  if (/^(full|ova|special|trailer|preview|bonus|movie|phim)/i.test(stripped)) {
    return stripped;
  }
  return `Tập ${stripped}`;
}
