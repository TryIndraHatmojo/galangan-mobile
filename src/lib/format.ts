// Indonesian number and date formatting, done by hand so it is identical on every JS engine.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const EMPTY = '–';
/** No view shows more decimals than this; see AGENTS.md. */
export const MAX_DECIMALS = 2;

export function formatNumber(value: number, minDecimals = 0, maxDecimals = minDecimals) {
  const [integer, fraction = ''] = Math.abs(value).toFixed(Math.min(maxDecimals, MAX_DECIMALS)).split('.');
  let decimals = fraction;
  while (decimals.length > minDecimals && decimals.endsWith('0')) decimals = decimals.slice(0, -1);
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sign = value < 0 && /[1-9]/.test(integer + decimals) ? '−' : '';
  return sign + grouped + (decimals ? `,${decimals}` : '');
}

/** "79,83%" */
export function percent(value: number | null, minDecimals = 2, maxDecimals = minDecimals) {
  return value === null ? EMPTY : `${formatNumber(value, minDecimals, maxDecimals)}%`;
}

/** Stage values and weights without trailing zeros: "100%", "71,1%", "41,7%". */
export const compactPercent = (value: number | null) => percent(value, 0, MAX_DECIMALS);

/** Percentage points: "32,84 pp" */
export function points(value: number | null) {
  return value === null ? EMPTY : `${formatNumber(value, 2)} pp`;
}

/** Signed deviation: "−18,67 pp", "+2,10 pp" */
export function deviation(value: number | null) {
  if (value === null) return EMPTY;
  const text = points(value);
  return value >= 0.005 ? `+${text}` : text;
}

function parseDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return { year, month, day };
}

/** "6 Okt 2020" */
export function formatDate(value: string) {
  const { year, month, day } = parseDate(value);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** "2 Des 2026, 10.15" from an ISO timestamp, in the device's time zone. */
export function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return EMPTY;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${pad(date.getHours())}.${pad(date.getMinutes())}`;
}

/** "245 KB", "1,2 MB" */
export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, 0, 0)} KB`;
  return `${formatNumber(bytes / (1024 * 1024), 0, 1)} MB`;
}

/** "30 Sep – 6 Okt 2020" */
export function dateRange(start: string, end: string) {
  const a = parseDate(start);
  const b = parseDate(end);
  const first = `${a.day} ${MONTHS[a.month - 1]}${a.year === b.year ? '' : ` ${a.year}`}`;
  return `${first} – ${formatDate(end)}`;
}

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** The API falls back to the end date when a period has no label of its own. */
export const periodLabel = (label: string) => (isDate(label) ? formatDate(label) : label);

/** Chart axis: "Minggu 14" → "M14". */
export function axisLabel(label: string) {
  if (isDate(label)) {
    const { month, day } = parseDate(label);
    return `${day} ${MONTHS[month - 1]}`;
  }
  return label.replace(/^Minggu\s+/i, 'M');
}
