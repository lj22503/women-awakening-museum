import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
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
  /** Gentle drift velocity in px/second (default: 22). Respects prefers-reduced-motion. */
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

const TEMP_COLOR_MAP: Record<ArchivePioneer['temperament'], string> = {
  NT: 'cobalt',
  NF: 'plum',
  SJ: 'emerald',
  SP: 'amber',
  OTHER: 'slate',
};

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

interface CorridorCardProps {
  entry: CorridorPioneer;
  plateNumber: number;
  lang: 'zh' | 'en';
  onSelect: (entry: ArchivePioneer) => void;
  onDragGuardCheck: () => boolean;
}

function formatPlate(n: number): string {
  return String(n).padStart(2, '0');
}

function CorridorCard({
  entry,
  plateNumber,
  lang,
  onSelect,
  onDragGuardCheck,
}: CorridorCardProps) {
  const { url, loading } = useAutoPortrait(entry.name, entry.nameEn, entry.portraitUrl);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgLoaded(false);
    setImgFailed(false);
  }, [url]);

  const colorKey = entry.color || TEMP_COLOR_MAP[entry.temperament] || 'slate';
  const monogram =
    entry.monogram ||
    entry.name.trim().charAt(0) ||
    entry.nameEn?.trim().charAt(0).toUpperCase() ||
    '她';
  const displayName = lang === 'zh' ? entry.name : entry.nameEn || entry.name;
  const subName =
    lang === 'zh'
      ? entry.nameEn && entry.nameEn !== entry.name
        ? entry.nameEn
        : entry.era || ''
      : entry.name !== entry.nameEn
      ? entry.name
      : entry.era || '';
  const showImage = Boolean(url) && !imgFailed;
  const isResolvingVisual = loading || (showImage && !imgLoaded);

  return (
    <button
      type="button"
      className="igc-card"
      onClick={() => {
        if (onDragGuardCheck()) return;
        onSelect(entry);
      }}
      aria-label={`${displayName} · ${entry.mbti}`}
    >
      <div className={`igc-poster igc-cf-${colorKey}`}>
        {/* Subtle full-bleed background index + oversized MBTI watermark behind portrait */}
        <span className="igc-poster-index" aria-hidden="true">
          NO.{formatPlate(plateNumber)}
        </span>
        <span className="igc-poster-watermark" aria-hidden="true">
          {entry.mbti}
        </span>

        {/* Gentle warm shimmer skeleton while portrait resolves or decodes */}
        {isResolvingVisual && <div className="igc-shimmer" aria-hidden="true" />}

        {/* Color-field monogram stays gracefully visible until portrait finishes fading in */}
        <div
          className={`igc-monogram ${showImage && imgLoaded ? 'is-hidden' : ''}`}
          aria-hidden="true"
        >
          <span className="igc-monogram-char">{monogram}</span>
        </div>

        {showImage && (
          <img
            src={url}
            alt={displayName}
            className={`igc-portrait ${imgLoaded ? 'is-loaded' : ''}`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgFailed(true)}
          />
        )}

        <div className="igc-poster-scrim" aria-hidden="true" />
        <span className="igc-badge">{entry.mbti}</span>
      </div>

      {/* Ultra-clean minimal typography directly on museum paper */}
      <div className="igc-meta">
        <div className="igc-meta-top">
          <div className="igc-name">{displayName}</div>
          <span className="igc-meta-arrow" aria-hidden="true">
            →
          </span>
        </div>
        {subName && <div className="igc-subname">{subName}</div>}
        <div className="igc-field">
          {entry.field ||
            (lang === 'zh'
              ? TEMP_LABEL_ZH[entry.temperament]
              : TEMP_LABEL_EN[entry.temperament])}
        </div>
      </div>
    </button>
  );
}

/**
 * Refined cinema-poster infinite horizontal gallery corridor.
 * Tall full-bleed color-field posters, warm shimmer loading skeleton,
 * smooth opacity + scale-settle portrait fade-in, and minimal museum typography.
 */
export default function InfiniteGalleryCorridor({
  pioneers,
  onSelectPioneer,
  lang = 'zh',
  initialFilter = 'all',
  titleZh = '先驱无限长廊',
  titleEn = 'Infinite Pioneer Corridor',
  subtitleZh = '拖拽、触控滑行或点击漫游 · 肖像由本地馆藏与维基百科无缝淡入',
  subtitleEn = 'Drag, swipe or auto-drift · Seamless fade-in from local archive & Wikipedia',
  speedPxPerSec = 22,
  className = '',
}: InfiniteGalleryCorridorProps) {
  const [filter, setFilter] = useState<CorridorTemperamentFilter>(initialFilter);
  const [isDrifting, setIsDrifting] = useState(true);
  const [isPausedByHover, setIsPausedByHover] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, moved: false });
  const dragSuppressClickRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'all') return pioneers;
    return pioneers.filter((p) => p.temperament === filter);
  }, [pioneers, filter]);

  const shouldLoop = filtered.length >= 4;
  const renderedEntries = useMemo(
    () => (shouldLoop ? [...filtered, ...filtered] : filtered),
    [filtered, shouldLoop]
  );

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    vp.scrollLeft = 0;
  }, [filter, shouldLoop, filtered.length]);

  useEffect(() => {
    if (!shouldLoop || !isDrifting || isPausedByHover || isDragging || prefersReducedMotion) {
      return;
    }
    const vp = viewportRef.current;
    if (!vp) return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(64, now - lastTs) / 1000;
      lastTs = now;
      const half = vp.scrollWidth / 2;

      if (half > 0) {
        vp.scrollLeft += speedPxPerSec * dt;
        if (vp.scrollLeft >= half) {
          vp.scrollLeft -= half;
        }
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [shouldLoop, isDrifting, isPausedByHover, isDragging, prefersReducedMotion, speedPxPerSec]);

  function normalizeLoopPosition(vp: HTMLDivElement): void {
    if (!shouldLoop) return;
    const half = vp.scrollWidth / 2;
    if (half <= 0) return;
    if (vp.scrollLeft >= half) {
      vp.scrollLeft -= half;
    } else if (vp.scrollLeft < 0) {
      vp.scrollLeft += half;
    }
  }

  function handleStep(direction: -1 | 1): void {
    const vp = viewportRef.current;
    if (!vp) return;
    const cardStep = Math.max(260, Math.round(vp.clientWidth * 0.64));
    vp.scrollBy({ left: direction * cardStep, behavior: 'smooth' });
    window.setTimeout(() => normalizeLoopPosition(vp), 420);
  }

  function handleWheel(e: ReactWheelEvent<HTMLDivElement>): void {
    const vp = viewportRef.current;
    if (!vp) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      normalizeLoopPosition(vp);
      return;
    }
    if (e.shiftKey || Math.abs(e.deltaY) > 0) {
      vp.scrollLeft += e.deltaY * 0.9;
      normalizeLoopPosition(vp);
      e.preventDefault();
    }
  }

  function handleMouseDown(e: ReactMouseEvent<HTMLDivElement>): void {
    const vp = viewportRef.current;
    if (!vp || e.button !== 0) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: vp.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  }

  function handleMouseMove(e: ReactMouseEvent<HTMLDivElement>): void {
    const vp = viewportRef.current;
    const drag = dragStateRef.current;
    if (!vp || !drag.active) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) {
      drag.moved = true;
    }
    vp.scrollLeft = drag.startScrollLeft - dx;
    normalizeLoopPosition(vp);
  }

  function endDrag(): void {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    if (drag.moved) {
      dragSuppressClickRef.current = true;
      window.setTimeout(() => {
        dragSuppressClickRef.current = false;
      }, 90);
    }
    drag.active = false;
    drag.moved = false;
    setIsDragging(false);
  }

  return (
    <section
      className={`igc-section ${className}`}
      aria-label={lang === 'zh' ? titleZh : titleEn}
    >
      <div className="igc-header">
        <div className="igc-title-block">
          <div className="igc-eyebrow">
            {lang === 'zh' ? 'EXHIBITION CORRIDOR' : 'INFINITE CORRIDOR'}
          </div>
          <h3 className="igc-title">
            {lang === 'zh' ? titleZh : titleEn}
            <span className="igc-count">{filtered.length}</span>
          </h3>
          <p className="igc-subtitle">{lang === 'zh' ? subtitleZh : subtitleEn}</p>
        </div>

        <div className="igc-controls">
          <div
            className="igc-filters"
            role="tablist"
            aria-label={lang === 'zh' ? '按气质筛选' : 'Filter by temperament'}
          >
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={filter === opt.id}
                className={`igc-filter-btn ${filter === opt.id ? 'is-active' : ''}`}
                onClick={() => setFilter(opt.id)}
              >
                {lang === 'zh' ? opt.zh : opt.en}
              </button>
            ))}
          </div>

          <div className="igc-transport">
            <button
              type="button"
              className="igc-icon-btn"
              onClick={() => handleStep(-1)}
              aria-label={lang === 'zh' ? '向左浏览' : 'Scroll left'}
              title={lang === 'zh' ? '向左' : 'Previous'}
            >
              ←
            </button>
            <button
              type="button"
              className={`igc-drift-btn ${isDrifting && !prefersReducedMotion ? 'is-active' : ''}`}
              onClick={() => setIsDrifting((prev) => !prev)}
              disabled={prefersReducedMotion}
              title={
                prefersReducedMotion
                  ? lang === 'zh'
                    ? '已遵循系统减少动态效果设置'
                    : 'Paused for prefers-reduced-motion'
                  : undefined
              }
            >
              {isDrifting && !prefersReducedMotion
                ? lang === 'zh'
                  ? '暂停'
                  : 'Pause'
                : lang === 'zh'
                ? '漫游'
                : 'Drift'}
            </button>
            <button
              type="button"
              className="igc-icon-btn"
              onClick={() => handleStep(1)}
              aria-label={lang === 'zh' ? '向右浏览' : 'Scroll right'}
              title={lang === 'zh' ? '向右' : 'Next'}
            >
              →
            </button>
          </div>
        </div>
      </div>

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
          onTouchStart={() => setIsPausedByHover(true)}
          onTouchEnd={() => setIsPausedByHover(false)}
        >
          <div className="igc-edge-fade igc-edge-left" aria-hidden="true" />
          <div className="igc-edge-fade igc-edge-right" aria-hidden="true" />

          <div
            ref={viewportRef}
            className={`igc-viewport ${isDragging ? 'is-dragging' : ''}`}
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={endDrag}
          >
            <div className="igc-track">
              {renderedEntries.map((entry, idx) => (
                <CorridorCard
                  key={`${entry.id}-${idx}`}
                  entry={entry}
                  plateNumber={(idx % Math.max(1, filtered.length)) + 1}
                  lang={lang}
                  onSelect={onSelectPioneer}
                  onDragGuardCheck={() => dragSuppressClickRef.current}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
