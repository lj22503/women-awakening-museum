import { allPersonalities } from '../data/allPersonalities';
import { personalities } from '../data/personalities';
import { additionalPersonalities } from '../data/personalities-additional';
import { additionalPersonalitiesPart2 } from '../data/personalities-additional-2';
import { additionalPersonalitiesPart3 } from '../data/personalities-additional-3';
import { additionalPersonalitiesPart4 } from '../data/personalities-additional-4';
import { additionalPersonalitiesPart5 } from '../data/personalities-additional-5';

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
  const candidates = [
    obj.works,
    obj.keyWorks,
    obj.representativeWorks,
    obj.books,
    obj.achievements,
    obj.achievement,
  ];
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (Array.isArray(val)) {
      const joined = val
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
        .slice(0, 4)
        .join('、');
      if (joined) return joined;
    }
  }
  return '';
}

function normalizeWoman(
  raw: unknown,
  fallbackMbti: string,
  index: number
): ArchivePioneer | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  // Guard: never treat a PersonalityType container ({ type, name, women: [...] }) as a person
  if (Array.isArray(obj.women) || Array.isArray(obj.roleModels) || Array.isArray(obj.figures)) {
    return null;
  }

  const name = readString(obj, ['name', 'nameZh', 'chineseName', 'name_zh']);
  const nameEn = readString(obj, ['nameEn', 'englishName', 'name_en']);
  if (!name || isBannedName(name, nameEn)) return null;

  const rawMbti = readString(obj, [
    'mbtiType',
    'mbti',
    'personalityType',
    'personality',
    'type',
  ]).toUpperCase();
  const mbtiMatch = rawMbti.match(/\b([IE][NS][TF][JP])\b/);
  const mbti = mbtiMatch
    ? mbtiMatch[1]
    : /^[IE][NS][TF][JP]$/.test(fallbackMbti)
    ? fallbackMbti
    : '';
  if (!mbti) return null;

  const birth = readString(obj, ['birthYear', 'birth']);
  const death = readString(obj, ['deathYear', 'death']);
  const era =
    readString(obj, ['era', 'years', 'lifespan', 'period', 'time']) ||
    (birth ? `${birth}–${death || ''}` : '');

  const field = readString(obj, [
    'title',
    'field',
    'fieldZh',
    'profession',
    'occupation',
    'category',
    'domain',
    'role',
    'identity',
  ]);
  const bio =
    readString(obj, [
      'introduction',
      'bio',
      'bioZh',
      'description',
      'summary',
      'intro',
      'methodology',
      'cognition',
      'tagline',
      'oneLiner',
    ]) || '';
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
    bio: bio || works || field || '',
    works: works || undefined,
  };
}

function collectFromPersonalityArray(
  groups: unknown,
  out: ArchivePioneer[],
  counter: { n: number }
): void {
  if (!Array.isArray(groups)) return;
  for (const item of groups) {
    if (!item || typeof item !== 'object') continue;
    const group = item as Record<string, unknown>;
    const rawType = readString(group, ['type', 'code', 'mbti', 'id']).toUpperCase();
    const mbtiMatch = rawType.match(/\b([IE][NS][TF][JP])\b/);
    const groupMbti = mbtiMatch ? mbtiMatch[1] : '';

    // Always descend into the `women` (or alternate array) property of a PersonalityType object
    if (Array.isArray(group.women)) {
      for (const w of group.women) {
        const parsed = normalizeWoman(w, groupMbti, counter.n++);
        if (parsed) out.push(parsed);
      }
      continue;
    }

    // Direct pioneer object fallback if an array stores flat Woman entries
    const direct = normalizeWoman(group, groupMbti, counter.n++);
    if (direct) out.push(direct);
  }
}

function dedupeKey(entry: ArchivePioneer): string {
  const base = (entry.name || entry.nameEn || '')
    .toLowerCase()
    .replace(/[\s·•.\-_'’"“”()（）]+/g, '')
    .trim();
  return base;
}

/**
 * Explicitly imports and merges ALL `app/src/data/personalities*.ts` and
 * `allPersonalities.ts` datasets, properly descending into every MBTI group's
 * `women[]` array (never misclassifying the 16 PersonalityType wrappers as people).
 * Filters out banned male/fictional entries and deduplicates by normalized name.
 */
export function loadFilteredArchivePioneers(
  seedPioneers: ArchivePioneer[] = []
): ArchivePioneer[] {
  const rawCollected: ArchivePioneer[] = [...seedPioneers];
  const counter = { n: 1 };

  // Explicitly traverse the unified dataset plus all 6 shard modules
  const sources: unknown[] = [
    allPersonalities,
    personalities,
    additionalPersonalities,
    additionalPersonalitiesPart2,
    additionalPersonalitiesPart3,
    additionalPersonalitiesPart4,
    additionalPersonalitiesPart5,
  ];

  for (const source of sources) {
    collectFromPersonalityArray(source, rawCollected, counter);
  }

  // Deduplicate by normalized Chinese/English name (keeping richest entry)
  const byKey = new Map<string, ArchivePioneer>();
  for (const entry of rawCollected) {
    if (isBannedName(entry.name, entry.nameEn)) continue;
    const key = dedupeKey(entry);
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
    } else {
      byKey.set(key, {
        ...existing,
        nameEn: existing.nameEn || entry.nameEn,
        era: existing.era || entry.era,
        field: existing.field || entry.field,
        works: existing.works || entry.works,
      });
    }
  }

  return Array.from(byKey.values());
}
