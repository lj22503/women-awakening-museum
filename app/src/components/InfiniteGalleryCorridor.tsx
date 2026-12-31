import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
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
  /** Smooth drift velocity in px/second (default: 32). Respects prefers-reduced-motion. */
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
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedUrl, setLoadedUrl] = useState('');
  const [failedUrl, setFailedUrl] = useState('');

  // Catch already-cached / synchronous local images whose `load` event fires before React attaches listeners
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
  const isResolvingVisual = loading || (showImage && !imgLoaded);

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
        <span className="igc-poster-index" aria-hidden="true">
          NO.{formatPlate(plateNumber)}
        </span>
        <span className="igc-poster-watermark" aria-hidden="true">
          {entry.mbti}
        </span>

        {isResolvingVisual && <div className="igc-shimmer" aria-hidden="true" />}

        <div
          className={`igc-monogram ${showImage && imgLoaded ? 'is-hidden' : ''}`}
          aria-hidden="true"
        >
          <span className="igc-monogram-char">{monogram}</span>
        </div>

        {showImage && (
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
        )}

        <div className="igc-poster-scrim" aria-hidden="true" />
        <span className="igc-badge">{entry.mbti}</span>
      </div>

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
 * Uses GPU-accelerated sub-pixel `translate3d` driven by a float accumulator
 * (never truncated to integer `scrollLeft`), so drift is silky smooth on every browser.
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
  speedPxPerSec = 32,
  className = '',
}: InfiniteGalleryCorridorProps) {
  const [filter, setFilter] = useState<CorridorTemperamentFilter>(initialFilter);
  const [isDrifting, setIsDrifting] = useState(true);
  const [isPausedByHover, setIsPausedByHover] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const halfWidthRef = useRef(0);
  const stepTargetRef = useRef<number | null>(null);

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

  const filtered = useMemo(() => {
    if (filter === 'all') return pioneers;
    return pioneers.filter((p) => p.temperament === filter);
  }, [pioneers, filter]);

  const shouldLoop = filtered.length >= 4;
  const renderedEntries = useMemo(
    () => (shouldLoop ? [...filtered, ...filtered] : filtered),
    [filtered, shouldLoop]
  );

  function wrapOffset(val: number): number {
    const half = halfWidthRef.current;
    if (!shouldLoop || half <= 0) return Math.max(0, val);
    let next = val % half;
    if (next < 0) next += half;
    return next;
  }

  function applyTransform(val: number): void {
    const track = trackRef.current;
    if (!track) return;
    const wrapped = wrapOffset(val);
    offsetRef.current = wrapped;
    track.style.transform = `translate3d(${-wrapped}px, 0, 0)`;
  }

  // Re-measure half track width when list changes or window resizes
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
  }, [filter, shouldLoop, filtered.length]);

  // Reset to start cleanly when switching temperament filters
  useEffect(() => {
    offsetRef.current = 0;
    stepTargetRef.current = null;
    if (trackRef.current) {
      trackRef.current.style.transform = 'translate3d(0px, 0, 0)';
    }
  }, [filter]);

  // Unified silky 60fps rAF loop for sub-pixel auto-drift & button step easing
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

      if (stepTargetRef.current !== null && !dragStateRef.current.active) {
        const delta = stepTargetRef.current - offsetRef.current;
        if (Math.abs(delta) < 0.8) {
          applyTransform(stepTargetRef.current);
          stepTargetRef.current = null;
        } else {
          const eased = offsetRef.current + delta * Math.min(1, dt * 8.5);
          offsetRef.current = eased;
          if (track) {
            track.style.transform = `translate3d(${-wrapOffset(eased)}px, 0, 0)`;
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

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [shouldLoop, isDrifting, isPausedByHover, isDragging, prefersReducedMotion, speedPxPerSec]);

  function handleStep(direction: -1 | 1): void {
    const stepDistance = 524; // ~2 tall cinema posters + gap
    stepTargetRef.current = (stepTargetRef.current ?? offsetRef.current) + direction * stepDistance;
  }

  function handleWheel(e: ReactWheelEvent<HTMLDivElement>): void {
    if (!shouldLoop && !trackRef.current) return;
    stepTargetRef.current = null;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      applyTransform(offsetRef.current + e.deltaX);
      return;
    }
    if (e.shiftKey || Math.abs(e.deltaY) > 0) {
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
