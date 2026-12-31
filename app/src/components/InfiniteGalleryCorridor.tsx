import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { createPortal } from 'react-dom';
import type { ArchivePioneer } from '../lib/archiveLoader';
import { useAutoPortrait } from '../lib/autoPortrait';
import './InfiniteGalleryCorridor.css';

export type CorridorTemperamentFilter = 'all' | 'NT' | 'NF' | 'SJ' | 'SP';

export interface CorridorPioneer extends ArchivePioneer {
  portraitUrl?: string;
  color?: string;
  monogram?: string;
}

export interface InfiniteGalleryCorridorProps {
  pioneers: CorridorPioneer[];
  onSelectPioneer: (entry: ArchivePioneer) => void;
  lang?: 'zh' | 'en';
  initialFilter?: CorridorTemperamentFilter;
  titleZh?: string;
  titleEn?: string;
  subtitleZh?: string;
  subtitleEn?: string;
  /** Smooth drift velocity in px/second (default: 30). Respects prefers-reduced-motion. */
  speedPxPerSec?: number;
  className?: string;
}

const FILTER_OPTIONS: Array<{ id: CorridorTemperamentFilter; zh: string; en: string }> = [
  { id: 'all', zh: '全部', en: 'All' },
  { id: 'NT', zh: 'NT', en: 'NT' },
  { id: 'NF', zh: 'NF', en: 'NF' },
  { id: 'SJ', zh: 'SJ', en: 'SJ' },
  { id: 'SP', zh: 'SP', en: 'SP' },
];

const FLAGSHIP_PALETTE = [
  '#2454E8', // Cobalt — Marie Curie / RADIUM
  '#C82820', // Vermilion — Frida Kahlo / VIVA
  '#C48312', // Ochre — Tu Youyou / HERB
  '#161616', // Obsidian — Virginia Woolf / ROOM
  '#5C2A5A', // Plum — Ruth Bader Ginsburg / DISSENT
  '#2B4657', // Slate Blue — Katherine Johnson / ORBIT
  '#1D5B44', // Deep Forest — Jane Goodall / ROOTS
  '#9E4427', // Terracotta — Still / Quiet power
] as const;

interface FlagshipSpec {
  rank: number;
  aliases: string[];
  color: string;
  wordmark: string;
  signature: string;
}

const FLAGSHIP_SPECS: FlagshipSpec[] = [
  {
    rank: 0,
    aliases: ['marie curie', '居里', '玛丽·居里', '玛丽居里'],
    color: '#2454E8',
    wordmark: 'RADIUM',
    signature: 'curie.',
  },
  {
    rank: 1,
    aliases: ['frida kahlo', '弗里达'],
    color: '#C82820',
    wordmark: 'VIVA',
    signature: 'kahlo.',
  },
  {
    rank: 2,
    aliases: ['tu youyou', '屠呦呦'],
    color: '#C48312',
    wordmark: 'HERB',
    signature: 'tu.',
  },
  {
    rank: 3,
    aliases: ['virginia woolf', '伍尔夫', '伍尔芙'],
    color: '#161616',
    wordmark: 'ROOM',
    signature: 'woolf.',
  },
  {
    rank: 4,
    aliases: ['ruth bader ginsburg', '金斯伯格', 'rbg'],
    color: '#5C2A5A',
    wordmark: 'DISSENT',
    signature: 'rbg.',
  },
  {
    rank: 5,
    aliases: ['katherine johnson', '凯瑟琳·约翰逊', '约翰逊'],
    color: '#2B4657',
    wordmark: 'ORBIT',
    signature: 'johnson.',
  },
  {
    rank: 6,
    aliases: ['jane goodall', '珍·古道尔', '古道尔', 'wangari maathai', '马塔伊'],
    color: '#1D5B44',
    wordmark: 'ROOTS',
    signature: 'goodall.',
  },
  {
    rank: 7,
    aliases: ['simone de beauvoir', '波伏娃', 'hannah rendt', 'hannah arendt', '阿伦特', 'toni morrison', '莫里森', 'emily dickinson', '狄金森'],
    color: '#9E4427',
    wordmark: 'STILL',
    signature: 'still.',
  },
];

const TEMP_LABEL_ZH: Record<ArchivePioneer['temperament'], string> = {
  NT: '理性分析者',
  NF: '理想外交家',
  SJ: '稳健守护者',
  SP: '行动探索者',
  OTHER: '馆藏先驱',
};

const TEMP_LABEL_EN: Record<ArchivePioneer['temperament'], string> = {
  NT: 'Analyst',
  NF: 'Diplomat',
  SJ: 'Sentinel',
  SP: 'Explorer',
  OTHER: 'Pioneer',
};

function normalizeLookup(raw?: string): string {
  return (raw || '').trim().toLowerCase();
}

function matchFlagship(entry: CorridorPioneer): FlagshipSpec | null {
  const hay = `${normalizeLookup(entry.name)} ${normalizeLookup(entry.nameEn)}`;
  for (const spec of FLAGSHIP_SPECS) {
    if (spec.aliases.some((alias) => hay.includes(alias))) {
      return spec;
    }
  }
  return null;
}

function extractSurname(entry: CorridorPioneer): string {
  const en = (entry.nameEn || '').replace(/\([^)]*\)/g, '').trim();
  if (en) {
    const parts = en.split(/\s+/).filter(Boolean);
    const last = parts[parts.length - 1] || '';
    const cleaned = last.replace(/[^a-zA-Z0-9-]/g, '');
    if (cleaned.length >= 2) return cleaned;
  }
  return '';
}

function getPosterVisual(entry: CorridorPioneer, index: number) {
  const spec = matchFlagship(entry);
  if (spec) {
    const surname = extractSurname(entry);
    const signature =
      spec.rank === 7 && surname ? `${surname.toLowerCase()}.` : spec.signature;
    return {
      color: spec.color,
      wordmark: spec.wordmark,
      signature,
      isFlagship: true,
    };
  }
  const surname = extractSurname(entry);
  const wordmark = surname ? surname.toUpperCase().slice(0, 9) : entry.mbti;
  const signature = surname ? `${surname.toLowerCase()}.` : `${entry.mbti.toLowerCase()}.`;
  const color = FLAGSHIP_PALETTE[index % FLAGSHIP_PALETTE.length];
  return {
    color,
    wordmark,
    signature,
    isFlagship: false,
  };
}

function readExtraField(entry: CorridorPioneer, keys: string[]): string {
  const record = entry as unknown as Record<string, unknown>;
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (Array.isArray(val)) {
      const joined = val.filter((v) => typeof v === 'string' && v.trim()).join(' · ');
      if (joined) return joined;
    }
  }
  return '';
}

function formatIndex(n: number): string {
  return String(n).padStart(2, '0');
}

function scrollToGiftScene(): void {
  const target =
    document.getElementById('gifts') ||
    document.getElementById('gift') ||
    document.getElementById('scene-05') ||
    document.querySelector('[data-scene="gifts"], .scene-gifts, .gifts-section, #exhibition-gift');
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const navButtons = Array.from(document.querySelectorAll('nav button, nav a, header button, header a'));
  const giftBtn = navButtons.find((el) => /05|礼物|gift/i.test(el.textContent || ''));
  if (giftBtn instanceof HTMLElement) {
    giftBtn.click();
    return;
  }
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
}

interface CorridorPosterProps {
  entry: CorridorPioneer;
  plateNumber: number;
  totalCount: number;
  color: string;
  wordmark: string;
  signature: string;
  lang: 'zh' | 'en';
  onOpenHall: (indexZeroBased: number) => void;
  onDragGuardCheck: () => boolean;
}

function CorridorPoster({
  entry,
  plateNumber,
  totalCount,
  color,
  wordmark,
  signature,
  lang,
  onOpenHall,
  onDragGuardCheck,
}: CorridorPosterProps) {
  const { url, loading } = useAutoPortrait(entry.name, entry.nameEn, entry.portraitUrl);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedUrl, setLoadedUrl] = useState('');
  const [failedUrl, setFailedUrl] = useState('');

  useEffect(() => {
    if (!url) return;
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoadedUrl(url);
    }
  }, [url]);

  const imgLoaded = Boolean(url) && loadedUrl === url;
  const imgFailed = Boolean(url) && failedUrl === url;
  const showImage = Boolean(url) && !imgFailed;
  const isResolving = loading || (showImage && !imgLoaded);

  const displayName = lang === 'zh' ? entry.name : entry.nameEn || entry.name;
  const monogram =
    entry.monogram ||
    entry.name.trim().charAt(0) ||
    entry.nameEn?.trim().charAt(0).toUpperCase() ||
    '她';

  return (
    <button
      type="button"
      className="igc-poster-card"
      style={{ '--p-color': color } as CSSProperties}
      onClick={() => {
        if (onDragGuardCheck()) return;
        onOpenHall(plateNumber - 1);
      }}
      aria-label={`${displayName} · ${entry.mbti}`}
    >
      <span className="igc-wordmark" aria-hidden="true">
        {wordmark}
      </span>

      {isResolving && <span className="igc-shimmer" aria-hidden="true" />}

      <span
        className={`igc-monogram ${showImage && imgLoaded ? 'is-hidden' : ''}`}
        aria-hidden="true"
      >
        {monogram}
      </span>

      {showImage && (
        <span className="igc-portrait-frame">
          <img
            ref={imgRef}
            key={url}
            src={url}
            alt={displayName}
            className={`igc-portrait ${imgLoaded ? 'is-loaded' : ''}`}
            decoding="async"
            draggable={false}
            referrerPolicy="no-referrer"
            onLoad={() => setLoadedUrl(url)}
            onError={() => setFailedUrl(url)}
          />
        </span>
      )}

      <span className="igc-bottom-vignette" aria-hidden="true" />

      <span className="igc-inline-meta">
        <span className="igc-inline-left">
          <span className="igc-inline-index">
            {formatIndex(plateNumber)} / {formatIndex(totalCount)} · {entry.mbti}
          </span>
          <span className="igc-inline-name">{displayName}</span>
        </span>
        <span className="igc-inline-signature" aria-hidden="true">
          {signature}
        </span>
      </span>
    </button>
  );
}

interface HallOverlayProps {
  entries: CorridorPioneer[];
  activeIndex: number;
  lang: 'zh' | 'en';
  onClose: () => void;
  onStep: (nextIndex: number) => void;
  onInviteToSalon: (entry: ArchivePioneer) => void;
}

function FullscreenHallOverlay({
  entries,
  activeIndex,
  lang,
  onClose,
  onStep,
  onInviteToSalon,
}: HallOverlayProps) {
  const total = entries.length;
  const safeIndex = ((activeIndex % total) + total) % total;
  const entry = entries[safeIndex];
  const visual = getPosterVisual(entry, safeIndex);
  const { url, loading } = useAutoPortrait(entry.name, entry.nameEn, entry.portraitUrl);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedUrl, setLoadedUrl] = useState('');
  const [failedUrl, setFailedUrl] = useState('');
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    setLoadedUrl('');
    setFailedUrl('');
    setReplayKey((k) => k + 1);
  }, [entry.id]);

  useEffect(() => {
    if (!url) return;
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoadedUrl(url);
    }
  }, [url, replayKey]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onStep((safeIndex + 1) % total);
      if (e.key === 'ArrowLeft') onStep((safeIndex - 1 + total) % total);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, onStep, safeIndex, total]);

  const imgLoaded = Boolean(url) && loadedUrl === url;
  const imgFailed = Boolean(url) && failedUrl === url;
  const showImage = Boolean(url) && !imgFailed;
  const displayName = lang === 'zh' ? entry.name : entry.nameEn || entry.name;
  const years = readExtraField(entry, ['years', 'lifespan', 'period']) || entry.era || '—';
  const fieldText =
    entry.field ||
    (lang === 'zh' ? TEMP_LABEL_ZH[entry.temperament] : TEMP_LABEL_EN[entry.temperament]);
  const tagline = readExtraField(entry, ['tagline', 'quote', 'motto', 'subtitle', 'summary']);
  const bio = readExtraField(entry, ['bio', 'description', 'story', 'achievement', 'breakthrough']);
  const works = readExtraField(entry, ['works', 'representativeWork', 'masterpiece', 'book']);
  const impact = readExtraField(entry, ['impact', 'legacy', 'contribution', 'award']);

  const dossierRows = [
    {
      label: lang === 'zh' ? '时代 / 年份' : 'Era / Years',
      value: years,
    },
    {
      label: lang === 'zh' ? '领域 / 身份' : 'Discipline',
      value: fieldText,
    },
    {
      label: lang === 'zh' ? 'MBTI / 气质' : 'MBTI / Group',
      value: `${entry.mbti} · ${
        lang === 'zh' ? TEMP_LABEL_ZH[entry.temperament] : TEMP_LABEL_EN[entry.temperament]
      }`,
    },
    {
      label: lang === 'zh' ? '代表作 / 突破' : 'Key Work',
      value: works || bio || (lang === 'zh' ? '馆藏档案收录中' : 'Archived in collection'),
    },
    {
      label: lang === 'zh' ? '精神回响' : 'Legacy',
      value: impact || tagline || (lang === 'zh' ? '以独立意志重塑时代的坐标' : 'Reshaping history with independent will'),
    },
  ];

  return createPortal(
    <div
      className="igc-hall-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${displayName} · ${entry.mbti}`}
      style={{ '--p-color': visual.color } as CSSProperties}
    >
      <div className="igc-hall-stage">
        <div className="igc-hall-topbar">
          <button type="button" className="igc-hall-nav-btn" onClick={onClose}>
            ← {lang === 'zh' ? '返回长廊' : 'Back to Corridor'}
          </button>
          <span className="igc-hall-counter">
            {formatIndex(safeIndex + 1)} / {formatIndex(total)}
          </span>
          <button
            type="button"
            className="igc-hall-nav-btn"
            onClick={() => onStep((safeIndex + 1) % total)}
          >
            {lang === 'zh' ? '下一位' : 'Next'} →
          </button>
        </div>

        <div key={`stage-${entry.id}-${replayKey}`} className="igc-hall-hero">
          <div className="igc-hall-wordmark" aria-hidden="true">
            {visual.wordmark}
          </div>

          {loading && !imgLoaded && <div className="igc-shimmer igc-hall-shimmer" aria-hidden="true" />}

          {showImage ? (
            <div className="igc-hall-portrait-wrap">
              <img
                ref={imgRef}
                key={url}
                src={url}
                alt={displayName}
                className={`igc-hall-portrait ${imgLoaded ? 'is-loaded' : ''}`}
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={() => setLoadedUrl(url)}
                onError={() => setFailedUrl(url)}
              />
            </div>
          ) : (
            <div className="igc-hall-monogram" aria-hidden="true">
              {entry.name.trim().charAt(0) || visual.wordmark.charAt(0)}
            </div>
          )}

          <div className="igc-hall-vignette" aria-hidden="true" />

          <div className="igc-hall-anchors">
            <div className="igc-hall-anchor-left">
              <h2 className="igc-hall-name">{displayName}</h2>
              <p className="igc-hall-sub">
                {years} · {fieldText}
              </p>
              {tagline && <p className="igc-hall-tagline">{tagline}</p>}
              <button
                type="button"
                className="igc-hall-replay"
                onClick={() => setReplayKey((k) => k + 1)}
              >
                Replay ↻
              </button>
            </div>

            <div className="igc-hall-anchor-center">
              {lang === 'zh' ? 'Scroll to explore' : 'Scroll to explore'} ↓
            </div>

            <div className="igc-hall-anchor-right">
              <span className="igc-hall-signature">{visual.signature}</span>
              <span className="igc-hall-mbti">{entry.mbti}</span>
            </div>
          </div>
        </div>
      </div>

      <section className="igc-hall-dossier">
        <div className="igc-hall-dossier-inner">
          <div className="igc-dossier-eyebrow">
            {lang === 'zh' ? 'CURATORIAL DOSSIER' : 'CURATORIAL DOSSIER'} ·{' '}
            {formatIndex(safeIndex + 1)} / {formatIndex(total)}
          </div>
          <h3 className="igc-dossier-title">
            {displayName}
            {entry.nameEn && entry.nameEn !== entry.name && (
              <span className="igc-dossier-en">{entry.nameEn}</span>
            )}
          </h3>
          {(bio || tagline) && <p className="igc-dossier-lead">{bio || tagline}</p>}

          <dl className="igc-dossier-table">
            {dossierRows.map((row) => (
              <div key={row.label} className="igc-dossier-row">
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>

          <div className="igc-dossier-actions">
            <button
              type="button"
              className="igc-invite-btn"
              onClick={() => {
                onInviteToSalon(entry);
                onClose();
              }}
            >
              {lang === 'zh' ? '邀请她进入 03 对话' : 'Invite her to Scene 03 Salon'} →
            </button>
            <button type="button" className="igc-return-btn" onClick={onClose}>
              ← {lang === 'zh' ? '返回长廊' : 'Back to Corridor'}
            </button>
          </div>
        </div>
      </section>
    </div>,
    document.body
  );
}

/**
 * 1:1 Restoration of the Women's Awakening Museum Portrait Corridor.
 * Tall solid color-field posters, giant white 900-weight wordmark behind multiply-blended
 * B&W portraits, inline bottom-edge typography, GPU translate3d infinite drift,
 * crisp 64px bottom control bar, and 100vh monochromatic fullscreen exhibition hall on click.
 */
export default function InfiniteGalleryCorridor({
  pioneers,
  onSelectPioneer,
  lang = 'zh',
  initialFilter = 'all',
  speedPxPerSec = 30,
  className = '',
}: InfiniteGalleryCorridorProps) {
  const [filter, setFilter] = useState<CorridorTemperamentFilter>(initialFilter);
  const [isDrifting, setIsDrifting] = useState(true);
  const [isPausedByHover, setIsPausedByHover] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [activeHallIndex, setActiveHallIndex] = useState<number | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const halfWidthRef = useRef(0);
  const stepTargetRef = useRef<number | null>(null);
  const lastReportedIdxRef = useRef(-1);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startOffset: number;
    moved: boolean;
  }>({ active: false, pointerId: null, startX: 0, startOffset: 0, moved: false });
  const dragSuppressClickRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Sort the 8 flagship figures to the front while preserving order for the remaining pioneers
  const sortedPioneers = useMemo(() => {
    const flagged: Array<{ entry: CorridorPioneer; rank: number; origIdx: number }> = [];
    const rest: CorridorPioneer[] = [];
    pioneers.forEach((entry, origIdx) => {
      const spec = matchFlagship(entry);
      if (spec) {
        flagged.push({ entry, rank: spec.rank, origIdx });
      } else {
        rest.push(entry);
      }
    });
    flagged.sort((a, b) => a.rank - b.rank || a.origIdx - b.origIdx);
    return [...flagged.map((f) => f.entry), ...rest];
  }, [pioneers]);

  const filtered = useMemo(() => {
    if (filter === 'all') return sortedPioneers;
    return sortedPioneers.filter((p) => p.temperament === filter);
  }, [sortedPioneers, filter]);

  const shouldLoop = filtered.length >= 4;
  const renderedEntries = useMemo(
    () => (shouldLoop ? [...filtered, ...filtered] : filtered),
    [filtered, shouldLoop]
  );

  const syncCurrentIndex = useCallback(
    (offset: number) => {
      const total = filtered.length;
      if (total === 0) return;
      const half = halfWidthRef.current;
      if (half <= 0) return;
      const avgStep = half / total;
      const next = ((Math.round(offset / Math.max(1, avgStep)) % total) + total) % total;
      if (next !== lastReportedIdxRef.current) {
        lastReportedIdxRef.current = next;
        setCurrentIndex(next);
      }
    },
    [filtered.length]
  );

  const wrapOffset = useCallback(
    (val: number): number => {
      const half = halfWidthRef.current;
      if (!shouldLoop || half <= 0) return Math.max(0, val);
      let next = val % half;
      if (next < 0) next += half;
      return next;
    },
    [shouldLoop]
  );

  const applyTransform = useCallback(
    (val: number): void => {
      const track = trackRef.current;
      if (!track) return;
      const wrapped = wrapOffset(val);
      offsetRef.current = wrapped;
      track.style.transform = `translate3d(${-wrapped}px, 0, 0)`;
      syncCurrentIndex(wrapped);
    },
    [syncCurrentIndex, wrapOffset]
  );

  useEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      halfWidthRef.current = shouldLoop ? track.scrollWidth / 2 : 0;
      applyTransform(offsetRef.current);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [filter, shouldLoop, filtered.length, applyTransform]);

  useEffect(() => {
    offsetRef.current = 0;
    stepTargetRef.current = null;
    lastReportedIdxRef.current = 0;
    setCurrentIndex(0);
    if (trackRef.current) {
      trackRef.current.style.transform = 'translate3d(0px, 0, 0)';
    }
  }, [filter]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(64, now - lastTs) / 1000;
      lastTs = now;

      const track = trackRef.current;
      if (track && shouldLoop) {
        const measuredHalf = track.scrollWidth / 2;
        if (measuredHalf > 0) {
          halfWidthRef.current = measuredHalf;
        }
      }

      if (activeHallIndex === null) {
        if (stepTargetRef.current !== null && !dragStateRef.current.active) {
          const delta = stepTargetRef.current - offsetRef.current;
          if (Math.abs(delta) < 0.8) {
            applyTransform(stepTargetRef.current);
            stepTargetRef.current = null;
          } else {
            const eased = offsetRef.current + delta * Math.min(1, dt * 8.5);
            offsetRef.current = eased;
            if (track) {
              const wrapped = wrapOffset(eased);
              track.style.transform = `translate3d(${-wrapped}px, 0, 0)`;
              syncCurrentIndex(wrapped);
            }
          }
        } else if (
          shouldLoop &&
          isDrifting &&
          !isPausedByHover &&
          !isDragging &&
          !prefersReducedMotion &&
          halfWidthRef.current > 0
        ) {
          applyTransform(offsetRef.current + speedPxPerSec * dt);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    activeHallIndex,
    applyTransform,
    isDragging,
    isDrifting,
    isPausedByHover,
    prefersReducedMotion,
    shouldLoop,
    speedPxPerSec,
    syncCurrentIndex,
    wrapOffset,
  ]);

  function handleStep(direction: -1 | 1): void {
    const stepDistance = Math.min(410, Math.max(280, Math.round(window.innerWidth * 0.62))) + 34;
    stepTargetRef.current = (stepTargetRef.current ?? offsetRef.current) + direction * stepDistance;
  }

  function handleWheel(e: ReactWheelEvent<HTMLDivElement>): void {
    if (!shouldLoop && !trackRef.current) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      stepTargetRef.current = null;
      applyTransform(offsetRef.current + e.deltaX);
      return;
    }
    if (e.shiftKey) {
      stepTargetRef.current = null;
      applyTransform(offsetRef.current + e.deltaY * 0.9);
      e.preventDefault();
    }
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stepTargetRef.current = null;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startOffset: offsetRef.current,
      moved: false,
    };
    setIsDragging(true);
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>): void {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) {
      drag.moved = true;
    }
    applyTransform(drag.startOffset - dx);
  }

  function endDrag(): void {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    if (drag.moved) {
      dragSuppressClickRef.current = true;
      window.setTimeout(() => {
        dragSuppressClickRef.current = false;
      }, 100);
    }
    drag.active = false;
    drag.pointerId = null;
    drag.moved = false;
    setIsDragging(false);
  }

  return (
    <section
      className={`igc-section ${className}`}
      aria-label={lang === 'zh' ? '人物长廊' : 'Portrait Corridor'}
    >
      {filtered.length === 0 ? (
        <div className="igc-empty">
          {lang === 'zh' ? '当前筛选暂无馆藏人物。' : 'No pioneers match this filter.'}
        </div>
      ) : (
        <div
          className="igc-viewport-wrap"
          onMouseEnter={() => setIsPausedByHover(true)}
          onMouseLeave={() => {
            setIsPausedByHover(false);
            endDrag();
          }}
          onFocus={() => setIsPausedByHover(true)}
          onBlur={() => setIsPausedByHover(false)}
        >
          <div className="igc-edge-fade igc-edge-left" aria-hidden="true" />
          <div className="igc-edge-fade igc-edge-right" aria-hidden="true" />

          <div
            className={`igc-viewport ${isDragging ? 'is-dragging' : ''}`}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <div ref={trackRef} className="igc-track">
              {renderedEntries.map((entry, idx) => {
                const origIdx = idx % Math.max(1, filtered.length);
                const visual = getPosterVisual(entry, origIdx);
                return (
                  <CorridorPoster
                    key={`${entry.id}-${idx}`}
                    entry={entry}
                    plateNumber={origIdx + 1}
                    totalCount={filtered.length}
                    color={visual.color}
                    wordmark={visual.wordmark}
                    signature={visual.signature}
                    lang={lang}
                    onOpenHall={(i) => setActiveHallIndex(i)}
                    onDragGuardCheck={() => dragSuppressClickRef.current}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Crisp 64px Bottom Control Bar */}
      <div className="igc-control-bar">
        <div className="igc-bar-step">
          <button
            type="button"
            className="igc-bar-arrow"
            onClick={() => handleStep(-1)}
            aria-label={lang === 'zh' ? '向左浏览' : 'Previous'}
          >
            ←
          </button>
          <span className="igc-bar-counter">
            {formatIndex(filtered.length === 0 ? 0 : currentIndex + 1)} / {formatIndex(filtered.length)}
          </span>
          <button
            type="button"
            className="igc-bar-arrow"
            onClick={() => handleStep(1)}
            aria-label={lang === 'zh' ? '向右浏览' : 'Next'}
          >
            →
          </button>
          <button
            type="button"
            className={`igc-bar-drift ${isDrifting && !prefersReducedMotion ? 'is-active' : ''}`}
            onClick={() => setIsDrifting((prev) => !prev)}
            disabled={prefersReducedMotion}
          >
            {isDrifting && !prefersReducedMotion
              ? lang === 'zh'
                ? '暂停'
                : 'Pause'
              : lang === 'zh'
              ? '漫游'
              : 'Drift'}
          </button>
        </div>

        <div
          className="igc-bar-filters"
          role="tablist"
          aria-label={lang === 'zh' ? '按气质筛选' : 'Filter by temperament'}
        >
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={filter === opt.id}
              className={`igc-bar-filter-btn ${filter === opt.id ? 'is-active' : ''}`}
              onClick={() => setFilter(opt.id)}
            >
              {lang === 'zh' ? opt.zh : opt.en}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="igc-bar-exit"
          onClick={scrollToGiftScene}
        >
          {lang === 'zh' ? '结束观展 · 领三件礼物' : 'Finish · Claim 3 Gifts'} →
        </button>
      </div>

      {activeHallIndex !== null && filtered.length > 0 && (
        <FullscreenHallOverlay
          entries={filtered}
          activeIndex={activeHallIndex}
          lang={lang}
          onClose={() => setActiveHallIndex(null)}
          onStep={(nextIdx) => setActiveHallIndex(nextIdx)}
          onInviteToSalon={(entry) => onSelectPioneer(entry)}
        />
      )}
    </section>
  );
}
