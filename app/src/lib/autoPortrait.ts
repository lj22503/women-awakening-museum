import { useEffect, useState } from 'react';

export interface AutoPortraitResult {
  url: string;
  loading: boolean;
  source: 'known' | 'local' | 'wiki' | 'none';
}

const CACHE_KEY = 'wam_auto_portrait_v1';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_CONCURRENCY = 4;
const FETCH_TIMEOUT_MS = 6500;

interface CacheEntry {
  url: string; // "" means cached miss so we never re-query Wikipedia
  ts: number;
}

type CacheStore = Record<string, CacheEntry>;

/**
 * All 54 verified local portrait assets currently shipped in `app/public/images/`.
 */
export const LOCAL_PORTRAIT_FILES = [
  'adele.jpg',
  'amandagorman.jpg',
  'amelia-earhart.jpg',
  'annie-ernaux.jpg',
  'audrey-hepburn.jpg',
  'ayn-rand.jpg',
  'bellhooks.jpg',
  'chimamanda.jpg',
  'coco-chanel.jpg',
  'condoleezza-rice.jpg',
  'cuicui.jpg',
  'eileen-gu.jpg',
  'emily-dickinson.jpg',
  'frida-kahlo.jpg',
  'gretathunberg.jpg',
  'hanjiang.jpg',
  'hannah-arendt.jpg',
  'haojingfang.jpg',
  'honghuang.jpg',
  'jane-austen.jpg',
  'jk-rowling.jpg',
  'katharine-hepburn.jpg',
  'liangning.jpg',
  'lifeifei.jpg',
  'lixueqin.jpg',
  'liyino.jpg',
  'lizzo.jpg',
  'madonna.jpg',
  'malala.jpg',
  'margaret-atwood.jpg',
  'margaret-thatcher.jpg',
  'marie-curie.jpg',
  'marilyn-monroe.jpg',
  'maya-angelou.jpg',
  'mayemusk.jpg',
  'michelleobama.jpg',
  'monachalabi.jpg',
  'mother-teresa.jpg',
  'nerioxman.jpg',
  'oprah-winfrey.jpg',
  'rebeccasolnit.jpg',
  'roxanegay.jpg',
  'sallyrooney.jpg',
  'sheryl-sandberg.jpg',
  'simone-de-beauvoir.jpg',
  'sonia-sotomayor.jpg',
  'tarawestover.jpg',
  'ueno.jpg',
  'ursula-leguin.jpg',
  'virginia-woolf.webp',
  'wangxiao.jpg',
  'yuxiuhua.jpg',
  'zhangguimei.jpg',
  'zhanglixing.jpg',
] as const;

function stripParenthetical(raw: string): string {
  return raw.replace(/\([^)]*\)/g, '').replace(/（[^）]*）/g, '').trim();
}

function normalizeKey(raw: string): string {
  return stripParenthetical(raw)
    .toLowerCase()
    .replace(/[\s·•.\-_'’"“”()（）,，/]+/g, '');
}

const LOCAL_PORTRAIT_RAW_ENTRIES: Array<[string, string[]]> = [
  ['adele.jpg', ['adele', 'adeleadkins', '阿黛尔']],
  ['amandagorman.jpg', ['amandagorman', '阿曼达戈尔曼']],
  ['amelia-earhart.jpg', ['ameliaearhart', '阿梅莉亚埃尔哈特']],
  ['annie-ernaux.jpg', ['annieernaux', '安妮埃尔诺']],
  ['audrey-hepburn.jpg', ['audreyhepburn', '奥黛丽赫本']],
  ['ayn-rand.jpg', ['aynrand', '安兰德']],
  ['bellhooks.jpg', ['bellhooks', 'gloriajeanwatkins', '贝尔胡克斯']],
  ['chimamanda.jpg', ['chimamanda', 'chimamandangoziadichie', '奇玛曼达', '奇玛曼达恩戈齐阿迪契', '阿迪契']],
  ['coco-chanel.jpg', ['cocochanel', 'gabriellechanel', '可可香奈儿', '香奈儿']],
  ['condoleezza-rice.jpg', ['condoleezzarice', '康多莉扎赖斯']],
  ['cuicui.jpg', ['cuicui', '崔崔', '翠翠']],
  ['eileen-gu.jpg', ['eileengu', 'guailing', '谷爱凌']],
  ['emily-dickinson.jpg', ['emilydickinson', '艾米莉狄金森', '狄金森']],
  ['frida-kahlo.jpg', ['fridakahlo', '弗里达卡罗', '弗里达']],
  ['gretathunberg.jpg', ['gretathunberg', '格蕾塔通贝里', '通贝里']],
  ['hanjiang.jpg', ['hankang', 'hanjiang', '韩江']],
  ['hannah-arendt.jpg', ['hannaharendt', '汉娜阿伦特', '阿伦特']],
  ['haojingfang.jpg', ['haojingfang', '郝景芳']],
  ['honghuang.jpg', ['honghuang', 'hunghuang', '洪晃']],
  ['jane-austen.jpg', ['janeausten', '简奥斯汀', '奥斯汀']],
  ['jk-rowling.jpg', ['jkrowling', 'joannerowling', 'rowling', 'jk罗琳', '罗琳']],
  ['katharine-hepburn.jpg', ['katharinehepburn', '凯瑟琳赫本']],
  ['liangning.jpg', ['liangning', '梁宁']],
  ['lifeifei.jpg', ['lifeifei', 'feifeili', '李飞飞']],
  ['lixueqin.jpg', ['lixueqin', '李雪琴']],
  ['liyino.jpg', ['liyino', 'liyinhe', '李银河']],
  ['lizzo.jpg', ['lizzo', 'melissavivianejeferson', '利佐']],
  ['madonna.jpg', ['madonna', 'madonnalouiseciccone', '麦当娜']],
  ['malala.jpg', ['malala', 'malalayousafzai', '马拉拉', '马拉拉优素福扎伊']],
  ['margaret-atwood.jpg', ['margaretatwood', '玛格丽特阿特伍德', '阿特伍德']],
  ['margaret-thatcher.jpg', ['margaretthatcher', '玛格丽特撒切尔', '撒切尔', '撒切尔夫人']],
  ['marie-curie.jpg', ['mariecurie', 'mariesklodowskacurie', '玛丽居里', '居里夫人']],
  ['marilyn-monroe.jpg', ['marilynmonroe', 'normajeanemortenson', '玛丽莲梦露', '梦露']],
  ['maya-angelou.jpg', ['mayaangelou', '玛雅安吉罗', '安吉罗']],
  ['mayemusk.jpg', ['mayemusk', '梅耶马斯克']],
  ['michelleobama.jpg', ['michelleobama', '米歇尔奥巴马']],
  ['monachalabi.jpg', ['monachalabi', '莫娜查拉比']],
  ['mother-teresa.jpg', ['motherteresa', 'saintteresaofcalcutta', '特蕾莎修女', '特里萨修女']],
  ['nerioxman.jpg', ['nerioxman', '内里奥克斯曼']],
  ['oprah-winfrey.jpg', ['oprahwinfrey', 'oprah', '奥普拉温弗瑞', '奥普拉']],
  ['rebeccasolnit.jpg', ['rebeccasolnit', '丽贝卡索尔尼特']],
  ['roxanegay.jpg', ['roxanegay', '罗克珊盖伊']],
  ['sallyrooney.jpg', ['sallyrooney', '萨莉鲁尼']],
  ['sheryl-sandberg.jpg', ['sherylsandberg', '谢丽尔桑德伯格']],
  ['simone-de-beauvoir.jpg', ['simonedebeauvoir', 'beauvoir', '西蒙娜德波伏娃', '西蒙娜波伏娃', '波伏娃']],
  ['sonia-sotomayor.jpg', ['soniasotomayor', '索尼娅索托马约尔']],
  ['tarawestover.jpg', ['tarawestover', '塔拉韦斯特弗']],
  ['ueno.jpg', ['ueno', 'chizukoueno', 'uenochizuko', '上野千鹤子']],
  ['ursula-leguin.jpg', ['ursulakleguin', 'ursulaleguin', '厄休拉勒古恩', '厄休拉k勒古恩', '勒古恩']],
  ['virginia-woolf.webp', ['virginiawoolf', '弗吉尼亚伍尔夫', '弗吉尼亚伍尔芙', '伍尔夫', '伍尔芙']],
  ['wangxiao.jpg', ['wangxiao', '王潇']],
  ['yuxiuhua.jpg', ['yuxiuhua', '余秀华']],
  ['zhangguimei.jpg', ['zhangguimei', '张桂梅']],
  ['zhanglixing.jpg', ['zhanglixing', 'zhangliling', '张立行', '张丽玲']],
];

/**
 * Normalized alias -> local `/images/<filename>` map for all 54 shipped portraits.
 */
export const LOCAL_PORTRAIT_MAP: Readonly<Record<string, string>> = (() => {
  const map: Record<string, string> = {};
  for (const [filename, aliases] of LOCAL_PORTRAIT_RAW_ENTRIES) {
    const publicPath = `/images/${filename}`;
    const stem = filename.replace(/\.[^.]+$/, '');
    map[normalizeKey(stem)] = publicPath;
    for (const alias of aliases) {
      map[normalizeKey(alias)] = publicPath;
    }
  }
  return map;
})();

/**
 * Resolves a local offline portrait path from `app/public/images/` if available.
 */
export function getLocalPortraitUrl(nameZh: string, nameEn?: string): string {
  const candidates = [nameZh, nameEn].filter((v): v is string => Boolean(v && v.trim()));
  for (const raw of candidates) {
    const key = normalizeKey(raw);
    if (!key) continue;
    if (LOCAL_PORTRAIT_MAP[key]) {
      return LOCAL_PORTRAIT_MAP[key];
    }
    // Also check if an embedded English or Chinese name inside parentheses matches
    const innerMatch = raw.match(/[（(]([^）)]+)[）)]/);
    if (innerMatch && innerMatch[1]) {
      const innerKey = normalizeKey(innerMatch[1]);
      if (innerKey && LOCAL_PORTRAIT_MAP[innerKey]) {
        return LOCAL_PORTRAIT_MAP[innerKey];
      }
    }
  }
  return '';
}

// ===== In-memory + localStorage 7-day TTL cache =====
const memoryCache = new Map<string, CacheEntry>();
let localCacheLoaded = false;

function loadLocalCache(): void {
  if (localCacheLoaded) return;
  localCacheLoaded = true;
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as CacheStore;
    const now = Date.now();
    for (const [k, entry] of Object.entries(parsed)) {
      if (entry && typeof entry.url === 'string' && typeof entry.ts === 'number') {
        if (now - entry.ts < CACHE_TTL_MS) {
          memoryCache.set(k, entry);
        }
      }
    }
  } catch {
    // Ignore storage quota or malformed JSON errors
  }
}

let persistTimer: number | null = null;
function schedulePersistCache(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (persistTimer !== null) return;
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    try {
      const store: CacheStore = {};
      const now = Date.now();
      for (const [k, entry] of memoryCache.entries()) {
        if (now - entry.ts < CACHE_TTL_MS) {
          store[k] = entry;
        }
      }
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota errors gracefully
    }
  }, 400);
}

function getCacheKey(nameZh: string, nameEn?: string): string {
  return normalizeKey(nameEn || '') || normalizeKey(nameZh);
}

function readCachedPortrait(key: string): string | null {
  loadLocalCache();
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts >= CACHE_TTL_MS) {
    memoryCache.delete(key);
    return null;
  }
  return entry.url;
}

function writeCachedPortrait(key: string, url: string): void {
  if (!key) return;
  loadLocalCache();
  memoryCache.set(key, { url, ts: Date.now() });
  schedulePersistCache();
}

// ===== Concurrency-limited Wikipedia REST Summary queue (max 4 in-flight) =====
type QueueJob = () => Promise<void>;
const pendingQueue: QueueJob[] = [];
let activeFetches = 0;
const inFlightRequests = new Map<string, Promise<string>>();

function pumpQueue(): void {
  while (activeFetches < MAX_CONCURRENCY && pendingQueue.length > 0) {
    const job = pendingQueue.shift();
    if (!job) break;
    activeFetches += 1;
    void job().finally(() => {
      activeFetches -= 1;
      pumpQueue();
    });
  }
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    pendingQueue.push(async () => {
      try {
        resolve(await task());
      } catch (err) {
        reject(err);
      }
    });
    pumpQueue();
  });
}

interface WikiSummaryPayload {
  type?: string;
  originalimage?: { source?: string };
  thumbnail?: { source?: string };
}

async function fetchWikiSummaryImage(lang: 'en' | 'zh', title: string): Promise<string> {
  const cleanTitle = stripParenthetical(title).replace(/\s+/g, '_');
  if (!cleanTitle) return '';

  const endpoint = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTitle)}`;
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      mode: 'cors',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return '';
    const data = (await res.json()) as WikiSummaryPayload;
    if (data.type === 'disambiguation') return '';
    return data.thumbnail?.source || data.originalimage?.source || '';
  } catch {
    return '';
  } finally {
    globalThis.clearTimeout(timer);
  }
}

/**
 * Automatically resolves a portrait URL for any pioneer:
 *  1. `knownUrl` (explicit URL or `/images/...` path)
 *  2. Local offline match in `LOCAL_PORTRAIT_MAP` (54 bundled images)
 *  3. Cached result from in-memory + `localStorage` (`wam_auto_portrait_v1`, 7-day TTL)
 *  4. Wikipedia REST Summary API (`en` first, fallback `zh`), queued with max 4 concurrent fetches
 *     (prefers fast `thumbnail.source` over multi-MB raw originals so cards fade in briskly)
 */
export async function resolveAutoPortrait(
  nameZh: string,
  nameEn?: string,
  knownUrl?: string
): Promise<string> {
  const trimmedKnown = knownUrl?.trim();
  if (trimmedKnown) return trimmedKnown;

  const localHit = getLocalPortraitUrl(nameZh, nameEn);
  if (localHit) return localHit;

  const cacheKey = getCacheKey(nameZh, nameEn);
  if (!cacheKey) return '';

  const cached = readCachedPortrait(cacheKey);
  if (cached !== null) return cached;

  const existingPromise = inFlightRequests.get(cacheKey);
  if (existingPromise) return existingPromise;

  const promise = enqueue(async () => {
    let found = '';
    if (nameEn && nameEn.trim()) {
      found = await fetchWikiSummaryImage('en', nameEn);
    }
    if (!found && nameZh && nameZh.trim()) {
      found = await fetchWikiSummaryImage('zh', nameZh);
    }
    writeCachedPortrait(cacheKey, found);
    return found;
  }).finally(() => {
    inFlightRequests.delete(cacheKey);
  });

  inFlightRequests.set(cacheKey, promise);
  return promise;
}

/**
 * React hook wrapping `resolveAutoPortrait` with synchronous fast-paths for
 * explicit URLs, local `/images/...` portraits, and warm cache hits.
 */
export function useAutoPortrait(
  nameZh: string,
  nameEn?: string,
  knownUrl?: string
): AutoPortraitResult {
  const trimmedKnown = knownUrl?.trim() || '';
  const localHit = trimmedKnown ? '' : getLocalPortraitUrl(nameZh, nameEn);
  const cacheKey = getCacheKey(nameZh, nameEn);

  const [state, setState] = useState<AutoPortraitResult>(() => {
    if (trimmedKnown) {
      return { url: trimmedKnown, loading: false, source: 'known' };
    }
    if (localHit) {
      return { url: localHit, loading: false, source: 'local' };
    }
    const cached = cacheKey ? readCachedPortrait(cacheKey) : null;
    if (cached !== null) {
      return {
        url: cached,
        loading: false,
        source: cached ? 'wiki' : 'none',
      };
    }
    return { url: '', loading: Boolean(cacheKey), source: 'none' };
  });

  useEffect(() => {
    if (trimmedKnown) {
      setState({ url: trimmedKnown, loading: false, source: 'known' });
      return;
    }
    if (localHit) {
      setState({ url: localHit, loading: false, source: 'local' });
      return;
    }
    if (!cacheKey) {
      setState({ url: '', loading: false, source: 'none' });
      return;
    }

    const cached = readCachedPortrait(cacheKey);
    if (cached !== null) {
      setState({
        url: cached,
        loading: false,
        source: cached ? 'wiki' : 'none',
      });
      return;
    }

    let cancelled = false;
    setState({ url: '', loading: true, source: 'none' });

    void resolveAutoPortrait(nameZh, nameEn, undefined).then((resolved) => {
      if (cancelled) return;
      setState({
        url: resolved,
        loading: false,
        source: resolved ? 'wiki' : 'none',
      });
    });

    return () => {
      cancelled = true;
    };
  }, [nameZh, nameEn, trimmedKnown, localHit, cacheKey]);

  return state;
}
