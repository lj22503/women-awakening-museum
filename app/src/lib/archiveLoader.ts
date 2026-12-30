export interface ArchivePioneer {
  id: string;
  name: string;
  nameEn?: string;
  mbti: string;
  temperament: 'NT' | 'NF' | 'SJ' | 'SP' | 'OTHER';
  field: string;
  era: string;
  bio: string;
  works?: string;
}

const BANNED_SUBSTRINGS = [
  '王小波',
  '朱宁',
  '张一鸣',
  '马克·帕克',
  '马克帕克',
  '德鲁·吉尔伯特·高达德',
  '德鲁高达德',
  '佩吉·奥尔森',
  '佩吉奥尔森',
  'wang xiaobo',
  'zhu ning',
  'zhang yiming',
  'mark parker',
  'drew goddard',
  'peggy olson',
];

function getTemperament(mbti: string): ArchivePioneer['temperament'] {
  const code = mbti.toUpperCase();
  if (/^[IE]N[TF][JP]$/.test(code)) {
    return code.includes('T') ? 'NT' : 'NF';
  }
  if (/^[IE]S[TF][JP]$/.test(code)) {
    return code.endsWith('J') ? 'SJ' : 'SP';
  }
  return 'OTHER';
}

function isBannedName(name: string, nameEn?: string): boolean {
  const combined = `${name} ${nameEn || ''}`.toLowerCase();
  return BANNED_SUBSTRINGS.some((token) => combined.includes(token.toLowerCase()));
}

function readString(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(val);
    }
  }
  return '';
}

function readWorks(obj: Record<string, unknown>): string {
  const candidates = [obj.works, obj.keyWorks, obj.representativeWorks, obj.books, obj.achievements, obj.achievement];
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (Array.isArray(val)) {
      const joined = val
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
        .slice(0, 3)
        .join('、');
      if (joined) return joined;
    }
  }
  return '';
}

function looksLikePioneer(item: unknown): item is Record<string, unknown> {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const obj = item as Record<string, unknown>;
  const name = readString(obj, ['name', 'nameZh', 'chineseName', 'name_zh', 'title']);
  const mbti = readString(obj, ['mbti', 'mbtiType', 'personality', 'personalityType', 'type']);
  if (!name || name.length > 48) return false;
  // Require an MBTI-like 4-letter code or a clear biography/role field
  const hasMbti = /^[IE][NS][TF][JP]$/i.test(mbti);
  const hasBio = Boolean(
    readString(obj, ['bio', 'description', 'summary', 'intro', 'tagline', 'quote', 'field', 'profession', 'role'])
  );
  return hasMbti || (hasBio && !Array.isArray(obj.roleModels) && !Array.isArray(obj.figures) && !Array.isArray(obj.questions));
}

function normalizeEntry(
  obj: Record<string, unknown>,
  fallbackMbti: string,
  index: number
): ArchivePioneer | null {
  const name = readString(obj, ['name', 'nameZh', 'chineseName', 'name_zh', 'title']);
  const nameEn = readString(obj, ['nameEn', 'englishName', 'name_en']);
  if (!name || isBannedName(name, nameEn)) return null;

  const rawMbti = readString(obj, ['mbti', 'mbtiType', 'personality', 'personalityType', 'type']).toUpperCase();
  const mbtiMatch = rawMbti.match(/\b([IE][NS][TF][JP])\b/);
  const mbti = mbtiMatch ? mbtiMatch[1] : /^[IE][NS][TF][JP]$/.test(fallbackMbti) ? fallbackMbti : '';
  if (!mbti) return null;

  const birth = readString(obj, ['birthYear', 'birth']);
  const death = readString(obj, ['deathYear', 'death']);
  const era =
    readString(obj, ['era', 'years', 'lifespan', 'period', 'time']) ||
    (birth ? `${birth}–${death || ''}` : '');

  const field = readString(obj, ['field', 'fieldZh', 'profession', 'occupation', 'category', 'domain', 'role', 'identity']);
  const bio =
    readString(obj, ['bio', 'bioZh', 'description', 'summary', 'intro', 'tagline', 'oneLiner', 'achievement', 'coreMethod']) ||
    readString(obj, ['thinking', 'cognition', 'strategy']);
  const works = readWorks(obj);
  const id = readString(obj, ['id', 'slug']) || `arch-${mbti.toLowerCase()}-${index}`;

  return {
    id,
    name,
    nameEn: nameEn || undefined,
    mbti,
    temperament: getTemperament(mbti),
    field,
    era,
    bio: bio || (works ? works : field || ''),
    works: works || undefined,
  };
}

function collectFromValue(
  value: unknown,
  hintKey: string,
  out: ArchivePioneer[],
  seenCounter: { n: number }
): void {
  const mbtiHintMatch = hintKey.toUpperCase().match(/\b([IE][NS][TF][JP])\b/);
  const hintMbti = mbtiHintMatch ? mbtiHintMatch[1] : '';

  if (Array.isArray(value)) {
    for (const item of value) {
      if (looksLikePioneer(item)) {
        const parsed = normalizeEntry(item, hintMbti, seenCounter.n++);
        if (parsed) out.push(parsed);
      } else if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const nestedMbti = readString(obj, ['code', 'mbti', 'type', 'id']).toUpperCase();
        for (const nestedKey of ['roleModels', 'figures', 'people', 'members', 'women', 'list', 'items', 'personalities']) {
          if (Array.isArray(obj[nestedKey])) {
            collectFromValue(obj[nestedKey], nestedMbti || hintMbti, out, seenCounter);
          }
        }
      }
    }
    return;
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (looksLikePioneer(record)) {
      const parsed = normalizeEntry(record, hintMbti, seenCounter.n++);
      if (parsed) out.push(parsed);
      return;
    }
    for (const [k, v] of Object.entries(record)) {
      collectFromValue(v, k, out, seenCounter);
    }
  }
}

/**
 * Dynamically loads, normalizes, deduplicates, and filters all real women pioneer
 * entries from the repository's existing `app/src/data/personalities*.ts` and
 * `allPersonalities.ts` modules, strictly excluding removed male/fictional entries.
 */
export function loadFilteredArchivePioneers(seedPioneers: ArchivePioneer[] = []): ArchivePioneer[] {
  const rawCollected: ArchivePioneer[] = [...seedPioneers];
  const counter = { n: 1 };

  const modules = import.meta.glob(
    [
      '../data/allPersonalities.ts',
      '../data/personalities.ts',
      '../data/personalities-additional*.ts',
    ],
    { eager: true }
  ) as Record<string, Record<string, unknown>>;

  for (const mod of Object.values(modules)) {
    for (const [exportName, exportVal] of Object.entries(mod)) {
      collectFromValue(exportVal, exportName, rawCollected, counter);
    }
  }

  // Deduplicate by normalized Chinese/English name (keeping richest entry)
  const byKey = new Map<string, ArchivePioneer>();
  for (const entry of rawCollected) {
    if (isBannedName(entry.name, entry.nameEn)) continue;
    const key = entry.name
      .toLowerCase()
      .replace(/[\s·•.\-_'’"“”()（）]+/g, '')
      .trim();
    if (!key) continue;

    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, entry);
      continue;
    }

    const existingScore =
      (existing.bio?.length || 0) +
      (existing.field?.length || 0) +
      (existing.works?.length || 0) +
      (existing.era?.length || 0);
    const nextScore =
      (entry.bio?.length || 0) +
      (entry.field?.length || 0) +
      (entry.works?.length || 0) +
      (entry.era?.length || 0);

    if (nextScore > existingScore) {
      byKey.set(key, {
        ...existing,
        ...entry,
        nameEn: entry.nameEn || existing.nameEn,
        era: entry.era || existing.era,
        field: entry.field || existing.field,
        works: entry.works || existing.works,
      });
    }
  }

  return Array.from(byKey.values());
}
