import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MEDIA_TYPE_COLORS,
  getItemBadgeKind,
  type MediaType,
  type TimelineItem,
} from '../types';
import { emitChronoSelect, onAvProgress, onChronoSelect } from '../events';
import { Tooltip } from './Tooltip';

interface SlidingTimelineProps {
  allItems: TimelineItem[];
  filteredItems: TimelineItem[];
  activeItem: TimelineItem | null;
  activeFilter: MediaType | 'all';
  onFilterChange: (filter: MediaType | 'all') => void;
}

const FILTER_OPTIONS: Array<{ id: MediaType | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'iiif', label: 'IIIF' },
  { id: '3d', label: '3D' },
  { id: 'av', label: 'AV' },
  { id: 'map', label: 'CSV / Map' },
  { id: 'linked-art', label: 'Linked Art' },
];

const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;
const DENSE_TIMELINE_THRESHOLD = 40;

interface TimelineClusterEntry {
  key: string;
  items: TimelineItem[];
  xStart: number;
  xEnd: number;
  barWidth: number;
  lane: number;
}

export const SlidingTimeline: React.FC<SlidingTimelineProps> = ({
  allItems,
  filteredItems,
  activeItem,
  activeFilter,
  onFilterChange,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(1024);
  const [scrollLeftPos, setScrollLeftPos] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(1.0);
  const scrollRafRef = useRef<number | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [playheadDateLabel, setPlayheadDateLabel] = useState<string>('');
  const [avProgressMap, setAvProgressMap] = useState<Record<string, number>>({});
  const [timelineStatus, setTimelineStatus] = useState<string>('');

  // Refs for drag physics and loop prevention
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const programmaticTimerRef = useRef<number | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartScrollRef = useRef<number>(0);
  const lastPointerXRef = useRef<number>(0);
  const lastPointerTimeRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const inertiaRafRef = useRef<number | null>(null);
  const didDragMoveRef = useRef<boolean>(false);
  const lastScrubbedIdRef = useRef<string | null>(null);

  const filteredItemsRef = useRef<TimelineItem[]>(filteredItems);
  const activeItemRef = useRef<TimelineItem | null>(activeItem);
  filteredItemsRef.current = filteredItems;
  activeItemRef.current = activeItem;

  // Measure viewport width via ResizeObserver so ticks & centering always adapt
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    setViewportWidth(el.clientWidth || 1024);
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setViewportWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute chronological domain [minMs, maxMs] and pixel scale
  const layout = useMemo(() => {
    const paddingHalf = Math.max(viewportWidth / 2, 240);

    if (filteredItems.length === 0) {
      const minMs = Date.UTC(1850, 0, 1);
      const maxMs = Date.UTC(1950, 0, 1);
      return {
        minMs,
        maxMs,
        spanMs: maxMs - minMs,
        innerWidth: Math.max(viewportWidth, 800),
        totalWidth: Math.max(viewportWidth, 800) + paddingHalf * 2,
        paddingHalf,
        timeToX: (ms: number) =>
          paddingHalf + ((ms - minMs) / (maxMs - minMs)) * Math.max(viewportWidth, 800),
        xToTime: (x: number) =>
          minMs + ((x - paddingHalf) / Math.max(viewportWidth, 800)) * (maxMs - minMs),
      };
    }

    let rawMin = Infinity;
    let rawMax = -Infinity;
    for (const item of filteredItems) {
      if (item.start < rawMin) rawMin = item.start;
      const itemEnd = item.end && item.end > item.start ? item.end : item.start;
      if (itemEnd > rawMax) rawMax = itemEnd;
    }

    const rawSpan = Math.max(rawMax - rawMin, MS_PER_YEAR * 5);
    const padMs = Math.max(rawSpan * 0.08, MS_PER_YEAR * 2);
    const minMs = rawMin - padMs;
    const maxMs = rawMax + padMs;
    const spanMs = Math.max(maxMs - minMs, MS_PER_YEAR * 6);

    // Base inner width ensures comfortable spacing per card & scales smoothly with zoom.
    // For dense gazetteers (> 40 items), bound track width so temporal clusters stay scannable.
    const isDense = filteredItems.length > DENSE_TIMELINE_THRESHOLD;
    const minCardBasedWidth = isDense
      ? Math.min(Math.max(filteredItems.length * 42, viewportWidth * 1.4), 12000)
      : Math.max(filteredItems.length * 230, viewportWidth * 1.05);
    const innerWidth = Math.round(minCardBasedWidth * zoom);
    const totalWidth = innerWidth + paddingHalf * 2;

    const timeToX = (ms: number) => paddingHalf + ((ms - minMs) / spanMs) * innerWidth;
    const xToTime = (x: number) => minMs + ((x - paddingHalf) / innerWidth) * spanMs;

    return { minMs, maxMs, spanMs, innerWidth, totalWidth, paddingHalf, timeToX, xToTime };
  }, [filteredItems, viewportWidth, zoom]);

  // Compute decade / year ruler ticks dynamically from scale & width
  const rulerTicks = useMemo(() => {
    const startYear = new Date(layout.minMs).getUTCFullYear();
    const endYear = new Date(layout.maxMs).getUTCFullYear();
    const totalYears = Math.max(1, endYear - startYear);
    const pxPerYear = layout.innerWidth / totalYears;

    let majorStep = 10;
    let minorStep = 2;
    if (pxPerYear >= 90) {
      majorStep = 1;
      minorStep = 1;
    } else if (pxPerYear >= 36) {
      majorStep = 5;
      minorStep = 1;
    } else if (pxPerYear >= 14) {
      majorStep = 10;
      minorStep = 2;
    } else if (pxPerYear >= 5) {
      majorStep = 25;
      minorStep = 5;
    } else if (pxPerYear >= 2) {
      majorStep = 50;
      minorStep = 10;
    } else {
      majorStep = 100;
      minorStep = 25;
    }

    const ticks: Array<{ year: number; x: number; isMajor: boolean; label: string }> = [];
    const firstTickYear = Math.ceil(startYear / minorStep) * minorStep;

    for (let yr = firstTickYear; yr <= endYear; yr += minorStep) {
      const d = new Date(0);
      d.setUTCFullYear(yr, 0, 1);
      d.setUTCHours(0, 0, 0, 0);
      const x = layout.timeToX(d.getTime());
      const isMajor = yr % majorStep === 0;
      ticks.push({
        year: yr,
        x,
        isMajor,
        label: yr < 0 ? `${Math.abs(yr)} BCE` : String(yr),
      });
    }
    return ticks;
  }, [layout]);

  const isDenseDataset = filteredItems.length > DENSE_TIMELINE_THRESHOLD;

  // Assign staggered rows (0 or 1); in dense datasets (>40 items), cluster colliding timestamps
  // into compact stack cards so simultaneous dates (e.g. 40 sites at >=600 CE) never pile up.
  const positionedCards = useMemo<TimelineClusterEntry[]>(() => {
    const laneRightEdge = [-Infinity, -Infinity];
    const cardWidth = 196;
    const gap = 14;

    if (!isDenseDataset) {
      return filteredItems.map((item, idx) => {
        const xStart = layout.timeToX(item.start);
        const xEnd = item.end && item.end > item.start ? layout.timeToX(item.end) : xStart;
        const barWidth = Math.max(0, xEnd - xStart);

        const preferred = idx % 2;
        let lane = preferred;
        if (xStart < laneRightEdge[preferred]) {
          const other = preferred === 0 ? 1 : 0;
          lane = xStart >= laneRightEdge[other] ? other : laneRightEdge[0] <= laneRightEdge[1] ? 0 : 1;
        }
        laneRightEdge[lane] = xStart + cardWidth + gap;

        return { key: item.id, items: [item], xStart, xEnd, barWidth, lane };
      });
    }

    // Group temporally colliding items within 104px into chronological cluster stacks
    const clusterRadiusPx = 104;
    const groups: Array<{ items: TimelineItem[]; xStart: number; xEnd: number }> = [];
    for (const item of filteredItems) {
      const xStart = layout.timeToX(item.start);
      const xEnd = item.end && item.end > item.start ? layout.timeToX(item.end) : xStart;
      const prev = groups[groups.length - 1];
      if (prev && xStart - prev.xStart < clusterRadiusPx) {
        prev.items.push(item);
        if (xEnd > prev.xEnd) prev.xEnd = xEnd;
      } else {
        groups.push({ items: [item], xStart, xEnd });
      }
    }

    return groups.map((group, idx) => {
      const preferred = idx % 2;
      let lane = preferred;
      if (group.xStart < laneRightEdge[preferred]) {
        const other = preferred === 0 ? 1 : 0;
        lane =
          group.xStart >= laneRightEdge[other]
            ? other
            : laneRightEdge[0] <= laneRightEdge[1]
              ? 0
              : 1;
      }
      laneRightEdge[lane] = group.xStart + cardWidth + gap;

      return {
        key: group.items[0].id,
        items: group.items,
        xStart: group.xStart,
        xEnd: group.xEnd,
        barWidth: Math.max(0, group.xEnd - group.xStart),
        lane,
      };
    });
  }, [filteredItems, isDenseDataset, layout]);

  // Viewport virtualization for dense timelines: mount only cards & ticks near the visible window
  const visibleWindow = useMemo(() => {
    const buffer = 520;
    return {
      minX: scrollLeftPos - buffer,
      maxX: scrollLeftPos + viewportWidth + buffer,
    };
  }, [scrollLeftPos, viewportWidth]);

  const visibleTicks = useMemo(() => {
    if (!isDenseDataset) return rulerTicks;
    return rulerTicks.filter((t) => t.x >= visibleWindow.minX && t.x <= visibleWindow.maxX);
  }, [isDenseDataset, rulerTicks, visibleWindow]);

  const visibleCards = useMemo(() => {
    if (!isDenseDataset) return positionedCards;
    return positionedCards.filter(
      (c) =>
        (c.xStart >= visibleWindow.minX - 220 && c.xStart <= visibleWindow.maxX + 220) ||
        (activeItem && c.items.some((it) => it.id === activeItem.id)),
    );
  }, [activeItem, isDenseDataset, positionedCards, visibleWindow]);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const scrollToX = useCallback((targetX: number, behavior: ScrollBehavior = 'smooth') => {
    const vp = viewportRef.current;
    if (!vp) return;
    const desiredScrollLeft = Math.max(0, targetX - vp.clientWidth / 2);
    setScrollLeftPos(desiredScrollLeft);

    isProgrammaticScrollRef.current = true;
    if (programmaticTimerRef.current) {
      window.clearTimeout(programmaticTimerRef.current);
    }

    vp.scrollTo({ left: desiredScrollLeft, behavior });

    programmaticTimerRef.current = window.setTimeout(
      () => {
        isProgrammaticScrollRef.current = false;
      },
      behavior === 'smooth' ? 520 : 60,
    );
  }, []);

  // Center on active item when event arrives from map, timeline click, or stage
  useEffect(() => {
    return onChronoSelect(({ item, source }) => {
      if (source === 'scrub' || source === 'av') return;
      const x = layout.timeToX(item.start);
      setPlayheadDateLabel(item.displayDate);
      scrollToX(x, 'smooth');
    });
  }, [layout, scrollToX]);

  // Initial center when dataset or zoom changes
  useEffect(() => {
    if (activeItem) {
      const x = layout.timeToX(activeItem.start);
      setPlayheadDateLabel(activeItem.displayDate);
      scrollToX(x, 'auto');
    }
  }, [activeItem?.id, zoom, filteredItems.length]);

  // AV timeupdate advances timeline playhead proportionally without interrupting AV playback
  useEffect(() => {
    return onAvProgress(({ itemId, progress }) => {
      setAvProgressMap((prev) => ({ ...prev, [itemId]: progress }));
      const item = filteredItemsRef.current.find((i) => i.id === itemId);
      if (!item || isDraggingRef.current) return;
      const xStart = layout.timeToX(item.start);
      const effectiveEnd =
        item.end && item.end > item.start ? item.end : item.start + MS_PER_YEAR * 2;
      const xEnd = layout.timeToX(effectiveEnd);
      const targetX = xStart + (xEnd - xStart) * Math.min(1, Math.max(0, progress));
      scrollToX(targetX, 'auto');
    });
  }, [layout, scrollToX]);

  // Auto-Play guided tour timer
  useEffect(() => {
    if (!isAutoPlaying || filteredItems.length <= 1) return;
    const timer = window.setInterval(() => {
      const list = filteredItemsRef.current;
      if (list.length === 0) return;
      const currIdx = list.findIndex((i) => i.id === activeItemRef.current?.id);
      const nextItem = list[(currIdx + 1) % list.length];
      emitChronoSelect(nextItem, 'timeline');
    }, 4500);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying, filteredItems.length]);

  // Handle manual timeline scroll (scrubbing + virtualized window tracking)
  const handleScroll = () => {
    const vp = viewportRef.current;
    if (!vp) return;

    if (isDenseDataset && scrollRafRef.current === null) {
      scrollRafRef.current = window.requestAnimationFrame(() => {
        scrollRafRef.current = null;
        if (viewportRef.current) {
          setScrollLeftPos(viewportRef.current.scrollLeft);
        }
      });
    }

    const centerX = vp.scrollLeft + vp.clientWidth / 2;
    const centerMs = layout.xToTime(centerX);
    const centerYear = new Date(centerMs).getUTCFullYear();
    setPlayheadDateLabel(centerYear < 0 ? `${Math.abs(centerYear)} BCE` : String(centerYear));

    if (isProgrammaticScrollRef.current) return;

    // Find cluster/item nearest to center playhead needle
    let nearest: TimelineItem | null = null;
    let bestDist = Infinity;
    for (const card of positionedCards) {
      const dist = Math.abs(card.xStart - centerX);
      if (dist < bestDist) {
        bestDist = dist;
        const activeInCluster = activeItemRef.current
          ? card.items.find((it) => it.id === activeItemRef.current!.id)
          : undefined;
        nearest = activeInCluster ?? card.items[0];
      }
    }

    if (nearest && bestDist < 140 && nearest.id !== lastScrubbedIdRef.current) {
      lastScrubbedIdRef.current = nearest.id;
      if (nearest.id !== activeItemRef.current?.id) {
        emitChronoSelect(nearest, 'scrub');
      }
    }
  };

  // Drag-to-scroll physics with inertia
  const stopInertia = () => {
    if (inertiaRafRef.current != null) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow clicking directly on buttons/cards without hijacking pointer capture immediately
    if ((e.target as HTMLElement).closest('button')) return;
    const vp = viewportRef.current;
    if (!vp) return;

    stopInertia();
    setIsAutoPlaying(false);
    isDraggingRef.current = true;
    didDragMoveRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartScrollRef.current = vp.scrollLeft;
    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = performance.now();
    velocityRef.current = 0;

    vp.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const vp = viewportRef.current;
    if (!vp) return;

    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 4) didDragMoveRef.current = true;

    const now = performance.now();
    const dt = Math.max(1, now - lastPointerTimeRef.current);
    const step = lastPointerXRef.current - e.clientX;
    velocityRef.current = (step / dt) * 16; // px per frame (~60fps)
    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = now;

    vp.scrollLeft = dragStartScrollRef.current - dx;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const vp = viewportRef.current;
    if (vp && vp.hasPointerCapture(e.pointerId)) {
      vp.releasePointerCapture(e.pointerId);
    }

    // Apply momentum inertia physics
    let v = velocityRef.current;
    if (Math.abs(v) > 0.6 && vp) {
      const step = () => {
        if (!vp || Math.abs(v) < 0.35) {
          inertiaRafRef.current = null;
          return;
        }
        vp.scrollLeft += v;
        v *= 0.92;
        inertiaRafRef.current = requestAnimationFrame(step);
      };
      inertiaRafRef.current = requestAnimationFrame(step);
    }
  };

  // Convert vertical mouse wheel over timeline into horizontal scroll using a non-passive
  // native listener (React's synthetic onWheel is passive, causing preventDefault() warnings).
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        if (e.cancelable) e.preventDefault();
        setIsAutoPlaying(false);
        vp.scrollLeft += e.deltaY;
      }
    };
    vp.addEventListener('wheel', handleWheel, { passive: false });
    return () => vp.removeEventListener('wheel', handleWheel);
  }, []);

  // Prev / Next transport
  const activeIdx = filteredItems.findIndex((it) => it.id === activeItem?.id);

  const handleStep = (delta: number) => {
    if (filteredItems.length === 0) return;
    setIsAutoPlaying(false);
    const current = activeIdx >= 0 ? activeIdx : 0;
    const nextIdx = (current + delta + filteredItems.length) % filteredItems.length;
    const nextItem = filteredItems[nextIdx];
    lastScrubbedIdRef.current = nextItem.id;
    emitChronoSelect(nextItem, 'timeline');
    setTimelineStatus(
      `Record ${nextIdx + 1} of ${filteredItems.length}: ${nextItem.title} (${nextItem.displayDate}).`,
    );
  };

  const handleTrackKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (filteredItems.length === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleStep(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleStep(-1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setIsAutoPlaying(false);
      const first = filteredItems[0];
      lastScrubbedIdRef.current = first.id;
      emitChronoSelect(first, 'timeline');
      setTimelineStatus(`First record: ${first.title} (${first.displayDate}).`);
    } else if (e.key === 'End') {
      e.preventDefault();
      setIsAutoPlaying(false);
      const last = filteredItems[filteredItems.length - 1];
      lastScrubbedIdRef.current = last.id;
      emitChronoSelect(last, 'timeline');
      setTimelineStatus(`Last record: ${last.title} (${last.displayDate}).`);
    }
  };

  // Counts per media filter pill
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: allItems.length, iiif: 0, '3d': 0, av: 0, map: 0, 'linked-art': 0 };
    for (const it of allItems) {
      c[it.media.type] = (c[it.media.type] || 0) + 1;
    }
    return c;
  }, [allItems]);

  return (
    <footer
      aria-label="Synchronized Sliding Timeline"
      data-tour="timeline"
      className="h-[220px] sm:h-52 shrink-0 flex flex-col border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 pb-[env(safe-area-inset-bottom)] select-none transition-colors"
    >
      {/* Polite live announcer for timeline navigation, filter, and zoom changes */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {timelineStatus}
      </div>

      {/* Top Timeline Controls Bar */}
      <div
        role="toolbar"
        aria-label="Timeline navigation, filters, and zoom"
        className="h-10 shrink-0 flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800/80 px-3 bg-slate-100/90 dark:bg-slate-900/70"
      >
        {/* Transport Controls */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <Tooltip content="Previous record" placement="top" align="start">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              disabled={filteredItems.length === 0}
              aria-label="Previous record"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 transition hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-950 dark:hover:text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </Tooltip>

          <Tooltip
            content={isAutoPlaying ? 'Pause guided timeline tour' : 'Start auto-play guided timeline tour'}
            placement="top"
          >
            <button
              type="button"
              onClick={() =>
                setIsAutoPlaying((p) => {
                  const next = !p;
                  setTimelineStatus(next ? 'Guided timeline tour started.' : 'Guided timeline tour paused.');
                  return next;
                })
              }
              disabled={filteredItems.length <= 1}
              aria-pressed={isAutoPlaying}
              aria-label={isAutoPlaying ? 'Pause guided tour' : 'Start auto-play guided tour'}
              className={`flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition disabled:opacity-40 ${
                isAutoPlaying
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {isAutoPlaying ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isAutoPlaying ? 'Touring' : 'Guided Tour'}</span>
            </button>
          </Tooltip>

          <Tooltip content="Next record" placement="top">
            <button
              type="button"
              onClick={() => handleStep(1)}
              disabled={filteredItems.length === 0}
              aria-label="Next record"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 transition hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-950 dark:hover:text-white disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </Tooltip>

          <span className="ml-0.5 sm:ml-1 shrink-0 whitespace-nowrap font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300">
            {filteredItems.length > 0 ? `${Math.max(1, activeIdx + 1)} / ${filteredItems.length}` : '0 / 0'}
          </span>
        </div>

        {/* Media-Type Filter Pills */}
        <div
          role="group"
          aria-label="Filter timeline by media type"
          data-tour="timeline-filters"
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto no-scrollbar py-1"
        >
          {FILTER_OPTIONS.map((opt) => {
            const count = counts[opt.id] ?? 0;
            const active = activeFilter === opt.id;
            const dotColor = opt.id === 'all' ? 'var(--chrono-accent, #6366f1)' : MEDIA_TYPE_COLORS[opt.id].hex;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onFilterChange(opt.id);
                  setTimelineStatus(`Filtered timeline to ${opt.label} (${count} records).`);
                }}
                className={`flex min-h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-600/15 dark:bg-indigo-500/25 font-semibold text-indigo-950 dark:text-white'
                    : 'border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: dotColor }}
                />
                <span>{opt.label}</span>
                <span className="font-mono text-[10px] opacity-80">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Zoom -/+ Scale Controls (+ compact cluster indicator on dense datasets) */}
        <div role="group" aria-label="Timeline zoom controls" className="flex shrink-0 items-center gap-1">
          {isDenseDataset && (
            <span
              data-testid="chrono-cluster-summary"
              className="hidden md:inline-flex items-center rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-indigo-700 dark:text-indigo-300"
            >
              {positionedCards.length} clusters
            </span>
          )}
          <Tooltip content="Zoom out timeline scale" placement="top" align="end">
            <button
              type="button"
              aria-label="Zoom out timeline"
              onClick={() =>
                setZoom((z) => {
                  const next = Math.max(0.5, Number((z - 0.35).toFixed(2)));
                  setTimelineStatus(`Timeline zoom ${Math.round(next * 100)}%.`);
                  return next;
                })
              }
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 transition hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-950 dark:hover:text-white"
            >
              <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </Tooltip>
          <span
            aria-label={`Current timeline zoom ${Math.round(zoom * 100)} percent`}
            className="hidden sm:inline-block w-11 text-center font-mono text-[11px] text-slate-700 dark:text-slate-300"
          >
            {Math.round(zoom * 100)}%
          </span>
          <Tooltip content="Zoom in timeline scale" placement="top" align="end">
            <button
              type="button"
              aria-label="Zoom in timeline"
              onClick={() =>
                setZoom((z) => {
                  const next = Math.min(8.0, Number((z + 0.5).toFixed(2)));
                  setTimelineStatus(`Timeline zoom ${Math.round(next * 100)}%.`);
                  return next;
                })
              }
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 transition hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-950 dark:hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Sliding Track Viewport + Fixed Center Indigo Playhead */}
      <div className="relative flex-1 min-h-0 overflow-hidden bg-slate-50 dark:bg-slate-950">
        {/* Fixed Center Indigo Playhead Needle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-20 -translate-x-1/2 flex flex-col items-center"
        >
          <div className="rounded-b-md bg-indigo-600 dark:bg-indigo-500 px-2 py-0.5 font-mono text-[10px] font-semibold text-white shadow-[0_0_12px_rgba(99,102,241,0.55)]">
            {playheadDateLabel || activeItem?.displayDate || '—'}
          </div>
          <div className="w-[2px] flex-1 bg-indigo-600 dark:bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.65)]" />
        </div>

        {/* Left/Right edge gradient vignettes */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-slate-50 dark:from-slate-950 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-slate-50 dark:from-slate-950 to-transparent" />

        {/* Scrollable Track */}
        <div
          ref={viewportRef}
          role="region"
          tabIndex={0}
          aria-label="Chronological timeline track. Use Left and Right arrow keys to step through records."
          onKeyDown={handleTrackKeyDown}
          onScroll={handleScroll}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="h-full w-full overflow-x-auto overflow-y-hidden cursor-grab active:cursor-grabbing chrono-timeline-scroll"
        >
          <div className="relative h-full" style={{ width: `${layout.totalWidth}px` }}>
            {/* Decade / Year Ruler Bar */}
            <div className="relative h-7 border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/80 dark:bg-slate-950/60">
              {visibleTicks.map((tick) => (
                <div
                  key={tick.year}
                  className="absolute bottom-0 flex flex-col items-center"
                  style={{ left: `${tick.x}px`, transform: 'translateX(-50%)' }}
                >
                  {tick.isMajor && (
                    <span className="mb-0.5 font-mono text-[10px] text-slate-600 dark:text-slate-400">
                      {tick.label}
                    </span>
                  )}
                  <div
                    className={`w-px ${
                      tick.isMajor
                        ? 'h-2.5 bg-slate-400 dark:bg-slate-500'
                        : 'h-1.5 bg-slate-300 dark:bg-slate-700/80'
                    }`}
                  />
                </div>
              ))}
            </div>

            {/* Vertical grid lines for major ticks */}
            <div className="pointer-events-none absolute inset-x-0 top-7 bottom-0">
              {visibleTicks
                .filter((t) => t.isMajor)
                .map((tick) => (
                  <div
                    key={`grid-${tick.year}`}
                    className="absolute inset-y-0 w-px bg-slate-200/80 dark:bg-slate-800/40"
                    style={{ left: `${tick.x}px` }}
                  />
                ))}
            </div>

            {/* Duration Bars & Staggered Event / Cluster Cards */}
            <div className="relative h-[calc(100%-1.75rem)]">
              {positionedCards.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  No records match the selected media filter.
                </div>
              ) : (
                visibleCards.map(({ key, items: clusterItems, xStart, barWidth, lane }) => {
                  const activeIndexInCluster = activeItem
                    ? clusterItems.findIndex((it) => it.id === activeItem.id)
                    : -1;
                  const isActive = activeIndexInCluster !== -1;
                  const item = isActive ? clusterItems[activeIndexInCluster] : clusterItems[0];
                  const extraCount = clusterItems.length - 1;
                  const style = MEDIA_TYPE_COLORS[item.media.type];
                  const badge = getItemBadgeKind(item);
                  const topOffset = lane === 0 ? 10 : 62;
                  const avProg = avProgressMap[item.id] ?? 0;

                  return (
                    <React.Fragment key={key}>
                      {/* Duration Bar (start -> end) */}
                      {barWidth > 6 && (
                        <div
                          className="pointer-events-none absolute h-1.5 rounded-full overflow-hidden"
                          style={{
                            left: `${xStart}px`,
                            width: `${barWidth}px`,
                            top: `${topOffset - 6}px`,
                            backgroundColor: `${style.hex}2b`,
                            border: `1px solid ${style.hex}66`,
                          }}
                        >
                          {item.media.type === 'av' && avProg > 0 && (
                            <div
                              className="h-full rounded-full transition-all duration-150"
                              style={{
                                width: `${Math.round(avProg * 100)}%`,
                                backgroundColor: style.hex,
                              }}
                            />
                          )}
                        </div>
                      )}

                      {/* Staggered Event or Temporal Cluster Stack Card */}
                      <button
                        type="button"
                        aria-current={isActive ? 'true' : undefined}
                        onClick={() => {
                          if (didDragMoveRef.current) return;
                          setIsAutoPlaying(false);
                          const targetItem =
                            extraCount > 0 && isActive
                              ? clusterItems[(activeIndexInCluster + 1) % clusterItems.length]
                              : item;
                          lastScrubbedIdRef.current = targetItem.id;
                          emitChronoSelect(targetItem, 'timeline');
                          if (extraCount > 0) {
                            const nextPos =
                              (isActive ? (activeIndexInCluster + 1) % clusterItems.length : 0) + 1;
                            setTimelineStatus(
                              `Cluster item ${nextPos} of ${clusterItems.length}: ${targetItem.title}.`,
                            );
                          }
                        }}
                        style={{
                          left: `${xStart}px`,
                          top: `${topOffset}px`,
                        }}
                        className={`group absolute flex min-h-11 w-[196px] flex-col rounded-lg border px-2.5 py-1.5 text-left transition ${
                          isActive
                            ? 'z-10 border-2 border-indigo-600 dark:border-indigo-400 bg-white dark:bg-slate-900/95 shadow-[0_0_0_2px_rgba(99,102,241,0.35),0_8px_20px_rgba(15,23,42,0.18)] dark:shadow-[0_0_0_2px_rgba(99,102,241,0.35),0_8px_20px_rgba(0,0,0,0.6)]'
                            : extraCount > 0
                              ? 'border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/85 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/90 shadow-[3px_3px_0_0_rgba(148,163,184,0.45)] dark:shadow-[3px_3px_0_0_rgba(51,65,85,0.75)]'
                              : 'border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/80 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/90 shadow-xs'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1 min-w-0">
                            <span
                              className={`inline-flex shrink-0 items-center rounded px-1.5 py-[1px] text-[9px] font-bold tracking-wider uppercase border ${style.bg} ${style.text} ${style.border}`}
                            >
                              {badge === 'LINKED-PLACES' ? 'LP' : badge}
                            </span>
                            {extraCount > 0 && (
                              <span
                                title={`${clusterItems.length} records in this period — click to cycle or zoom in to expand`}
                                className="inline-flex shrink-0 items-center rounded bg-indigo-600/15 dark:bg-indigo-500/25 px-1 py-[1px] font-mono text-[9px] font-semibold text-indigo-700 dark:text-indigo-200"
                              >
                                +{extraCount}
                              </span>
                            )}
                          </div>
                          <span className="truncate font-mono text-[10px] text-slate-600 dark:text-slate-400">
                            {item.displayDate}
                          </span>
                        </div>
                        <div className="mt-1 truncate text-[11px] font-medium text-slate-900 dark:text-slate-100 group-hover:text-slate-950 dark:group-hover:text-white">
                          {item.title}
                        </div>
                      </button>
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
