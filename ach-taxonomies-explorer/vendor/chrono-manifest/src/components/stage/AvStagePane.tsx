import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Captions, ExternalLink, Headphones, PlayCircle, Volume2 } from 'lucide-react';
import type { TimelineItem } from '../../types';
import { emitAvProgress } from '../../events';
import { extractVimeoVideoId, extractYouTubeVideoId, normalizeWebVtt } from '../../adapters';
import { Tooltip } from '../Tooltip';

interface AvStagePaneProps {
  item: TimelineItem;
}

interface ParsedCue {
  start: number;
  end: number;
  text: string;
}

function parseVttTimestamp(ts: string): number {
  const token = ts.trim().split(/\s+/)[0].replace(',', '.');
  const parts = token.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(parts[0]) || 0;
}

function parseVttCues(vttText?: string): ParsedCue[] {
  if (!vttText) return [];
  const cues: ParsedCue[] = [];
  const blocks = vttText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n{2,}/);
  for (const block of blocks) {
    const lines = block.trim().split('\n');
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;
    const [startRaw, endRaw] = lines[timeIdx].split('-->');
    const text = lines.slice(timeIdx + 1).join(' ').trim();
    if (text) {
      const start = parseVttTimestamp(startRaw);
      const end = parseVttTimestamp(endRaw);
      if (Number.isFinite(start) && Number.isFinite(end)) {
        cues.push({ start, end, text });
      }
    }
  }
  return cues;
}

function parseTemporalFragment(targetId?: string): { start?: number; end?: number } {
  if (!targetId) return {};
  const match = targetId.match(/t=([\d.]+)(?:,([\d.]+))?/i);
  if (!match) return {};
  return {
    start: Number(match[1]),
    end: match[2] ? Number(match[2]) : undefined,
  };
}

function isAudioUrl(url: string, mimeType?: string): boolean {
  if (mimeType?.toLowerCase().startsWith('audio/')) return true;
  if (mimeType?.toLowerCase().startsWith('video/')) return false;
  const clean = url.split('#')[0].split('?')[0].toLowerCase();
  return /\.(mp3|wav|ogg|opus|m4a|flac|aac)$/.test(clean);
}

function inferAvMimeType(url: string, mimeType?: string): string | undefined {
  if (mimeType?.trim()) return mimeType.trim();
  const clean = url.split('#')[0].split('?')[0].toLowerCase();
  if (clean.endsWith('.mp4') || clean.endsWith('.m4v')) return 'video/mp4';
  if (clean.endsWith('.webm')) return 'video/webm';
  if (clean.endsWith('.ogv')) return 'video/ogg';
  if (clean.endsWith('.mov')) return 'video/quicktime';
  if (clean.endsWith('.mp3')) return 'audio/mpeg';
  if (clean.endsWith('.wav')) return 'audio/wav';
  if (clean.endsWith('.ogg')) return 'audio/ogg';
  if (clean.endsWith('.opus')) return 'audio/opus';
  if (clean.endsWith('.m4a')) return 'audio/mp4';
  if (clean.endsWith('.flac')) return 'audio/flac';
  if (clean.endsWith('.aac')) return 'audio/aac';
  return undefined;
}

export const AvStagePane: React.FC<AvStagePaneProps> = ({ item }) => {
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [vttBlobUrl, setVttBlobUrl] = useState<string | null>(null);
  const [remoteVttContent, setRemoteVttContent] = useState<string | undefined>(undefined);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [embedSeekStart, setEmbedSeekStart] = useState<number | null>(null);

  const youtubeId = useMemo(
    () => extractYouTubeVideoId(item.media.sourceUrl),
    [item.media.sourceUrl],
  );
  const vimeoId = useMemo(
    () => (youtubeId ? null : extractVimeoVideoId(item.media.sourceUrl)),
    [youtubeId, item.media.sourceUrl],
  );
  const isEmbeddedVideo = Boolean(youtubeId || vimeoId);

  const audioMode = !isEmbeddedVideo && isAudioUrl(item.media.sourceUrl, item.media.mimeType);
  const resolvedMimeType = useMemo(
    () => (isEmbeddedVideo ? undefined : inferAvMimeType(item.media.sourceUrl, item.media.mimeType)),
    [isEmbeddedVideo, item.media.sourceUrl, item.media.mimeType],
  );
  const normalizedInlineVtt = useMemo(
    () => normalizeWebVtt(item.media.vttContent),
    [item.media.vttContent],
  );
  const fragment = useMemo(() => parseTemporalFragment(item.media.targetId), [item.media.targetId]);

  const embedUrl = useMemo(() => {
    if (youtubeId) {
      const params = new URLSearchParams({ rel: '0' });
      const startSec = embedSeekStart ?? fragment.start;
      if (startSec != null && startSec > 0) {
        params.set('start', String(Math.floor(startSec)));
      }
      if (fragment.end != null && fragment.end > 0) {
        params.set('end', String(Math.floor(fragment.end)));
      }
      if (embedSeekStart != null) {
        params.set('autoplay', '1');
      }
      return `https://www.youtube-nocookie.com/embed/${youtubeId}?${params.toString()}`;
    }
    if (vimeoId) {
      const startSec = embedSeekStart ?? fragment.start;
      const hash = startSec != null && startSec > 0 ? `#t=${Math.floor(startSec)}s` : '';
      return `https://player.vimeo.com/video/${vimeoId}${hash}`;
    }
    return null;
  }, [youtubeId, vimeoId, fragment.start, fragment.end, embedSeekStart]);

  // Fetch remote WebVTT URL when no inline vttContent is provided so the interactive transcript works too
  useEffect(() => {
    if (normalizedInlineVtt || !item.media.vttUrl || typeof fetch !== 'function') {
      setRemoteVttContent(undefined);
      return;
    }
    let cancelled = false;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;

    fetch(item.media.vttUrl, controller ? { signal: controller.signal } : undefined)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((text) => {
        if (!cancelled) {
          setRemoteVttContent(normalizeWebVtt(text));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRemoteVttContent(undefined);
        }
      });

    return () => {
      cancelled = true;
      controller?.abort();
    };
  }, [normalizedInlineVtt, item.media.vttUrl]);

  const effectiveVttContent = normalizedInlineVtt || remoteVttContent;
  const cues = useMemo(() => parseVttCues(effectiveVttContent), [effectiveVttContent]);

  // Build Blob URL for inline WebVTT captions (works even when the remote media server lacks CORS headers)
  useEffect(() => {
    if (!normalizedInlineVtt) {
      setVttBlobUrl(null);
      return;
    }
    const blob = new Blob([normalizedInlineVtt], { type: 'text/vtt' });
    const url = URL.createObjectURL(blob);
    setVttBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [normalizedInlineVtt]);

  const trackSrc = item.media.vttUrl || vttBlobUrl || undefined;
  const needsCrossOrigin = Boolean(item.media.vttUrl);

  // Reset state when switching AV item
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setMediaError(null);
    setEmbedSeekStart(null);
  }, [item.id, item.media.sourceUrl]);

  const handleLoadedMetadata = (e: React.SyntheticEvent<HTMLMediaElement>) => {
    const el = e.currentTarget;
    setDuration(Number.isFinite(el.duration) ? el.duration : 0);
    if (fragment.start != null && fragment.start > 0 && fragment.start < el.duration) {
      el.currentTime = fragment.start;
    }
    if (el.textTracks && el.textTracks[0]) {
      el.textTracks[0].mode = captionsEnabled ? 'showing' : 'hidden';
    }
  };

  // AV timeupdate advances timeline playhead proportionally without interrupting playback
  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLMediaElement>) => {
    const el = e.currentTarget;
    const ct = el.currentTime || 0;
    const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
    setCurrentTime(ct);
    if (dur > 0) {
      emitAvProgress({
        itemId: item.id,
        currentTime: ct,
        duration: dur,
        progress: Math.min(1, Math.max(0, ct / dur)),
      });
    }
  };

  const handleToggleCaptions = () => {
    const next = !captionsEnabled;
    setCaptionsEnabled(next);
    const el = mediaRef.current;
    if (el?.textTracks?.[0]) {
      el.textTracks[0].mode = next ? 'showing' : 'hidden';
    }
  };

  const activeCue = cues.find((c) => currentTime >= c.start && currentTime <= c.end);

  const fmtTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="flex h-full w-full flex-col justify-between overflow-y-auto bg-gradient-to-b from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900/90 dark:to-slate-950 p-3 sm:p-5 transition-colors">
      {/* Compact Media Metadata & Controls Bar (title is already shown in PolymorphicStage context bar) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800/80">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-300">
            {audioMode ? <Headphones className="h-3.5 w-3.5" aria-hidden="true" /> : <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />}
          </div>
          <div className="truncate font-mono text-[11px] text-slate-600 dark:text-slate-300">
            <span>{item.displayDate}</span>
            {item.media.targetId ? ` · Fragment ${item.media.targetId}` : ''}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isEmbeddedVideo ? (
            <a
              href={item.media.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition hover:border-rose-500/60 hover:text-rose-700 dark:hover:text-rose-300"
            >
              <span>{youtubeId ? 'Open on YouTube' : 'Open on Vimeo'}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          ) : (
            <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
              {fmtTime(currentTime)} / {duration > 0 ? fmtTime(duration) : '--:--'}
            </span>
          )}
          {(trackSrc || cues.length > 0) && (
            <Tooltip content="Toggle synchronized WebVTT captions and transcript" placement="bottom" align="end">
              <button
                type="button"
                aria-pressed={captionsEnabled}
                onClick={handleToggleCaptions}
                className={`flex min-h-7 items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                  captionsEnabled
                    ? 'border-rose-500/60 bg-rose-500/15 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200 font-semibold'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Captions className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WebVTT {captionsEnabled ? 'ON' : 'OFF'}</span>
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {trackSrc ? `WebVTT captions ${captionsEnabled ? 'enabled' : 'disabled'}.` : ''}
      </div>

      {/* Player Surface */}
      <div className="my-4 flex flex-1 flex-col items-center justify-center">
        {embedUrl ? (
          <div className="relative w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-black shadow-2xl aspect-video">
            <iframe
              key={embedUrl}
              src={embedUrl}
              title={`${youtubeId ? 'YouTube' : 'Vimeo'} video player: ${item.title}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        ) : audioMode ? (
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>HTML5 Archival Audio Stream</span>
              </div>
              <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400">
                Synced with timeline playhead
              </span>
            </div>
            <audio
              ref={(node) => {
                mediaRef.current = node;
              }}
              key={item.media.sourceUrl}
              aria-label={`Archival audio player: ${item.title}`}
              controls
              crossOrigin={needsCrossOrigin ? 'anonymous' : undefined}
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              onError={() =>
                setMediaError(
                  'Unable to load the remote audio stream. Check the URL, format, or CORS headers.',
                )
              }
              className="w-full"
            >
              <source src={item.media.sourceUrl} type={resolvedMimeType} />
              {trackSrc && (
                <track kind="captions" src={trackSrc} srcLang="en" label="English" default />
              )}
            </audio>
          </div>
        ) : (
          <div className="relative w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-black shadow-2xl">
            <video
              ref={(node) => {
                mediaRef.current = node;
              }}
              key={item.media.sourceUrl}
              aria-label={`Archival video player: ${item.title}`}
              controls
              playsInline
              crossOrigin={needsCrossOrigin ? 'anonymous' : undefined}
              poster={item.media.posterUrl}
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              onError={() =>
                setMediaError(
                  'Unable to load the remote video stream. Check the URL, codec support, or CORS headers.',
                )
              }
              className="max-h-[340px] w-full object-contain bg-black"
            >
              <source src={item.media.sourceUrl} type={resolvedMimeType} />
              {trackSrc && (
                <track kind="captions" src={trackSrc} srcLang="en" label="English" default />
              )}
            </video>
          </div>
        )}

        {mediaError && (
          <div
            role="alert"
            className="mt-3 flex w-full max-w-2xl items-start justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
              <span>{mediaError}</span>
            </div>
            {item.media.sourceUrl && (
              <a
                href={item.media.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-medium text-sky-700 dark:text-sky-300 hover:underline"
              >
                <span>Open URL</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        {/* Active WebVTT Caption Readout */}
        {captionsEnabled && cues.length > 0 && (
          <div
            role="region"
            aria-label="Synchronized WebVTT transcript"
            className="mt-4 w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-slate-900/80 p-3.5 shadow-sm"
          >
            <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <span>Synchronized WebVTT Transcript</span>
              <span className="text-indigo-700 dark:text-indigo-300">Playhead Linked</span>
            </div>
            <div className="space-y-1.5">
              {cues.map((cue, idx) => {
                const isCurrent = activeCue === cue;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-current={isCurrent ? 'true' : undefined}
                    aria-label={`Jump to ${fmtTime(cue.start)}: ${cue.text}`}
                    onClick={() => {
                      if (isEmbeddedVideo) {
                        setEmbedSeekStart(cue.start);
                      } else if (mediaRef.current) {
                        mediaRef.current.currentTime = cue.start;
                      }
                    }}
                    className={`flex min-h-8 w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                      isCurrent
                        ? 'bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-950 dark:text-white font-semibold border border-indigo-500/50'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-950 dark:hover:text-white border border-transparent'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0 font-mono text-[10px] text-indigo-700 dark:text-indigo-300">
                      {fmtTime(cue.start)}
                    </span>
                    <span className="leading-relaxed">{cue.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Summary Footer */}
      {item.summary && (
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800/80 pt-3">
          {item.summary}
        </p>
      )}
    </div>
  );
};
