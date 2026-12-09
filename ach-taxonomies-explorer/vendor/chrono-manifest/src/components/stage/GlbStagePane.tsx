import React, { useEffect, useRef, useState } from 'react';
import {
  defineGlbModelViewer,
  type GlbModelViewerElement,
} from '@micropasts/glb-model-viewer/web-component';
import type { Paradata } from '@micropasts/glb-model-viewer';
import { Box, Eye, Grid3x3, Sun } from 'lucide-react';
import type { AppTheme, ChronoLogoConfig, TimelineItem } from '../../types';
import { onChronoSelect } from '../../events';
import { Tooltip } from '../Tooltip';

defineGlbModelViewer();

interface GlbStagePaneProps {
  item: TimelineItem | null;
  visible: boolean;
  theme: AppTheme;
  logo?: ChronoLogoConfig | null;
}

type CameraPreset = 'top' | 'iso' | 'front';

const CAMERA_PRESET_META: Array<{ id: CameraPreset; label: string; description: string }> = [
  { id: 'top', label: 'Top', description: 'Switch 3D camera to overhead top-down view' },
  { id: 'iso', label: 'Isometric', description: 'Switch 3D camera to balanced isometric view' },
  { id: 'front', label: 'Detail', description: 'Switch 3D camera to front close-up detail view' },
];

export const GlbStagePane: React.FC<GlbStagePaneProps> = ({
  item,
  visible,
  theme,
  logo = null,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const viewerElRef = useRef<GlbModelViewerElement | null>(null);
  const themeRef = useRef<AppTheme>(theme);
  const logoRef = useRef<ChronoLogoConfig | null>(logo);
  themeRef.current = theme;
  logoRef.current = logo;

  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');
  const [wireframeOn, setWireframeOn] = useState<boolean>(false);
  const [studioLightBoost, setStudioLightBoost] = useState<boolean>(false);
  const [modelStats, setModelStats] = useState<{ triangles?: number; vertices?: number } | null>(
    null,
  );
  const [active3dItem, setActive3dItem] = useState<TimelineItem | null>(
    item?.media.type === '3d' ? item : null,
  );
  const [liveStatus, setLiveStatus] = useState<string>('');

  // Helper to locate and invoke exposed controls inside <glb-model-viewer> shadow DOM
  const clickShadowControl = (matchers: RegExp[]): boolean => {
    const el = viewerElRef.current;
    const shadow = el?.shadowRoot;
    if (!shadow) return false;

    const buttons = Array.from(shadow.querySelectorAll('button'));
    for (const matcher of matchers) {
      const target = buttons.find((btn) => {
        const label = [
          btn.getAttribute('aria-label') || '',
          btn.getAttribute('title') || '',
          btn.textContent || '',
        ]
          .join(' ')
          .trim();
        return matcher.test(label);
      });
      if (target) {
        target.click();
        return true;
      }
    }
    return false;
  };

  const handleCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    if (preset === 'top') {
      clickShadowControl([/\btop\b/i]);
      setLiveStatus('3D camera set to Top view.');
    } else if (preset === 'iso') {
      clickShadowControl([/\biso/i, /isometric/i]);
      setLiveStatus('3D camera set to Isometric view.');
    } else {
      clickShadowControl([/\bfront\b/i, /\bside\b/i, /\bdetail\b/i]);
      setLiveStatus('3D camera set to Detail view.');
    }
  };

  const handleToggleWireframe = () => {
    setWireframeOn((prev) => {
      const next = !prev;
      setLiveStatus(next ? '3D mesh wireframe overlay enabled.' : '3D mesh wireframe overlay disabled.');
      return next;
    });
    clickShadowControl([/wireframe/i]);
  };

  const handleToggleLighting = () => {
    const next = !studioLightBoost;
    setStudioLightBoost(next);
    setLiveStatus(
      next ? 'High-contrast bright lighting enabled.' : 'Standard studio lighting restored.',
    );
    const shadow = viewerElRef.current?.shadowRoot;
    if (!shadow) return;
    const rangeInputs = Array.from(shadow.querySelectorAll<HTMLInputElement>('input[type="range"]'));
    const exposureSlider = rangeInputs.find((inp) =>
      /exposure|light|intensity/i.test(
        `${inp.getAttribute('aria-label') || ''} ${inp.getAttribute('title') || ''} ${inp.name || ''}`,
      ),
    );
    if (exposureSlider) {
      const nextVal = next ? '1.6' : '1.0';
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      setter?.call(exposureSlider, nextVal);
      exposureSlider.dispatchEvent(new Event('input', { bubbles: true }));
      exposureSlider.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      clickShadowControl([/relief|sculpt|pbr|light/i]);
    }
  };

  const applyItemToElement = (target: TimelineItem) => {
    if (target.media.type !== '3d') return;
    setActive3dItem(target);
    setModelStats(null);
    setWireframeOn(false);
    setActivePreset('iso');
    setLiveStatus(`Loading 3D model: ${target.title}.`);

    const el = viewerElRef.current;
    if (!el) return;

    const paradata = (target.raw?.paradata as Paradata | undefined) ?? {
      title: target.title,
      recordId: target.id,
      objectMetadata: [
        { label: 'Date', value: target.displayDate },
        ...(target.location
          ? [
              {
                label: 'Coordinates',
                value: `${target.location.lat.toFixed(4)}, ${target.location.lng.toFixed(4)}`,
              },
            ]
          : []),
      ],
      labNotes: target.summary || undefined,
    };

    const knownMaxDimensionMm =
      typeof target.raw?.knownMaxDimensionMm === 'number'
        ? target.raw.knownMaxDimensionMm
        : null;

    el.setAttribute('model-url', target.media.sourceUrl);
    el.setAttribute('aria-label', `Interactive 3D model: ${target.title}`);
    el.props = {
      modelUrl: target.media.sourceUrl,
      title: target.title,
      subtitle: target.displayDate,
      badge: '3D GLB',
      initialTheme: themeRef.current,
      initialBackground: themeRef.current === 'dark' ? '#090d16' : '#e2e8f0',
      showHeader: true,
      showBottomToolbar: true,
      showScaleBar: true,
      showReferenceObjects: true,
      showParadata: true,
      showTelemetry: true,
      showThemeToggle: false,
      enableMeasure: true,
      enableCalibrate: true,
      enableExport: true,
      enableFullscreen: true,
      knownMaxDimensionMm,
      desktopRailControls: true,
      paradata,
      logo: logoRef.current,
      onLoad: (stats) => {
        setModelStats({ triangles: stats.triangles, vertices: stats.vertices });
        const triText =
          typeof stats.triangles === 'number' ? ` (${stats.triangles.toLocaleString()} triangles)` : '';
        setLiveStatus(`3D model loaded: ${target.title}${triText}.`);
      },
    };
  };

  // Explicitly release detached Three.js WebGL contexts inside <glb-model-viewer> shadow DOM
  // so repeated 3D <-> non-3D switches never exhaust Chromium's 16-context WebGL slot budget.
  const releaseDetachedShadowWebGL = (canvases: HTMLCanvasElement[]) => {
    if (canvases.length === 0) return;
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        for (const canvas of canvases) {
          if (canvas.isConnected) continue;
          try {
            const gl =
              (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
              (canvas.getContext('webgl') as WebGLRenderingContext | null);
            if (gl && !gl.isContextLost()) {
              gl.getExtension('WEBGL_lose_context')?.loseContext();
            }
          } catch {
            // Ignore if context is already disposed
          }
        }
      }, 60);
    });
  };

  // Mount custom element once inside wrapper and bind ResizeObserver
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const el = document.createElement('glb-model-viewer') as GlbModelViewerElement;
    el.style.width = '100%';
    el.style.height = '100%';
    el.style.display = 'block';
    wrapper.appendChild(el);
    viewerElRef.current = el;

    if (item && item.media.type === '3d') {
      applyItemToElement(item);
    }

    const ro = new ResizeObserver(() => {
      window.dispatchEvent(new Event('resize'));
    });
    ro.observe(wrapper);

    return () => {
      ro.disconnect();
      if (viewerElRef.current === el) {
        viewerElRef.current = null;
      }
      const canvases = Array.from(el.shadowRoot?.querySelectorAll('canvas') ?? []);
      // Hide immediately, then remove asynchronously so <glb-model-viewer>'s
      // internal disconnectedCallback() -> reactRoot.unmount() never executes
      // synchronously during a parent React render/commit (e.g. StrictMode).
      el.style.display = 'none';
      window.setTimeout(() => {
        if (el.isConnected) {
          el.remove();
        }
        releaseDetachedShadowWebGL(canvases);
      }, 0);
    };
  }, []);

  // Wire directly to chronomanifest:select event bus
  useEffect(() => {
    return onChronoSelect(({ item: selected }) => {
      if (selected.media.type === '3d') {
        applyItemToElement(selected);
      }
    });
  }, []);

  // Sync <glb-model-viewer> theme when ChronoManifest theme toggles
  const prevThemeRef = useRef<AppTheme>(theme);
  useEffect(() => {
    if (prevThemeRef.current === theme) return;
    prevThemeRef.current = theme;
    const el = viewerElRef.current;
    if (el && active3dItem) {
      el.props = {
        ...el.props,
        initialTheme: theme,
        initialBackground: theme === 'dark' ? '#090d16' : '#e2e8f0',
      };
      clickShadowControl([/theme|dark mode|light mode/i]);
    }
  }, [theme]);

  // Re-apply when item changes or becomes visible; release Three.js WebGL contexts when hidden
  useEffect(() => {
    if (visible && item && item.media.type === '3d') {
      if (active3dItem?.id !== item.id || active3dItem?.media.sourceUrl !== item.media.sourceUrl) {
        applyItemToElement(item);
      }
      let timerId: number | null = null;
      const rafId = window.requestAnimationFrame(() => {
        if (typeof window === 'undefined') return;
        window.dispatchEvent(new Event('resize'));
        timerId = window.setTimeout(() => {
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('resize'));
          }
        }, 120);
      });
      return () => {
        window.cancelAnimationFrame(rafId);
        if (timerId !== null) window.clearTimeout(timerId);
      };
    }

    if (!visible && active3dItem) {
      // Brief debounce avoids WebGL thrashing when rapidly scrubbing across non-3D items
      const disposeTimer = window.setTimeout(() => {
        const el = viewerElRef.current;
        if (el) {
          const canvases = Array.from(el.shadowRoot?.querySelectorAll('canvas') ?? []);
          el.removeAttribute('model-url');
          el.props = { modelUrl: '' };
          releaseDetachedShadowWebGL(canvases);
        }
        setActive3dItem(null);
        setModelStats(null);
      }, 150);
      return () => window.clearTimeout(disposeTimer);
    }
    return undefined;
  }, [item?.id, item?.media.sourceUrl, visible]);

  return (
    <div
      className={`relative h-full w-full flex-col bg-slate-100 dark:bg-slate-950 ${visible ? 'flex' : 'hidden'}`}
      aria-hidden={!visible}
    >
      {/* Polite live announcer for 3D viewer state changes (WCAG 4.1.2 / 4.1.3) */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveStatus}
      </div>

      {/* Docked Camera Presets & Wireframe / Lighting Controls */}
      <div
        role="toolbar"
        aria-label="3D model viewer controls"
        className="shrink-0 flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-slate-800/90 bg-white dark:bg-slate-950 px-3 py-1.5 transition-colors"
      >
        <div
          role="group"
          aria-label="3D camera presets"
          className="flex items-center rounded-lg border border-slate-300 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900/90 p-0.5"
        >
          <span
            aria-hidden="true"
            className="flex items-center gap-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300"
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            Camera
          </span>
          {CAMERA_PRESET_META.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <Tooltip key={preset.id} content={preset.description} placement="bottom" align="start">
                <button
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleCameraPreset(preset.id)}
                  className={`min-h-7 min-w-7 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    isActive
                      ? 'bg-violet-600 text-white font-semibold shadow-sm'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              </Tooltip>
            );
          })}
        </div>

        <Tooltip content="Toggle mesh wireframe overlay on the 3D model" placement="bottom">
          <button
            type="button"
            aria-pressed={wireframeOn}
            onClick={handleToggleWireframe}
            className={`flex min-h-7 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
              wireframeOn
                ? 'border-violet-500 bg-violet-600 text-white font-semibold'
                : 'border-slate-300 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <Grid3x3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{wireframeOn ? 'Wireframe: On' : 'Wireframe: Off'}</span>
          </button>
        </Tooltip>

        <Tooltip content="Toggle between standard studio and bright high-contrast lighting" placement="bottom">
          <button
            type="button"
            aria-pressed={studioLightBoost}
            onClick={handleToggleLighting}
            className={`flex min-h-7 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
              studioLightBoost
                ? 'border-amber-600 bg-amber-700 text-white font-semibold'
                : 'border-slate-300 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{studioLightBoost ? 'Lighting: Bright' : 'Lighting: Studio'}</span>
          </button>
        </Tooltip>

        {modelStats?.triangles != null && (
          <div className="ml-auto hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/80 px-2.5 py-1 font-mono text-[10px] text-slate-700 dark:text-slate-300">
            <Box className="h-3 w-3 text-violet-700 dark:text-violet-400" aria-hidden="true" />
            <span>{modelStats.triangles.toLocaleString()} tris</span>
          </div>
        )}
      </div>

      {/* MicroPasts <glb-model-viewer> Web Component Mount */}
      <div
        ref={wrapperRef}
        role="region"
        aria-label={
          active3dItem
            ? `Interactive 3D model viewport: ${active3dItem.title}`
            : 'Interactive 3D model viewport'
        }
        className="min-h-0 flex-1 w-full"
      />
    </div>
  );
};
