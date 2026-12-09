import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { MapLayerMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Compass, Layers, LocateFixed, Maximize, Minimize, Mountain } from 'lucide-react';
import { MEDIA_TYPE_COLORS, getItemBadgeKind, type AppTheme, type TimelineItem } from '../types';
import { emitChronoSelect, onChronoSelect } from '../events';
import { ensureMaplibreWorkerUrl, needsAsyncMaplibreWorkerInit } from './maplibreWorker';
import { Tooltip } from './Tooltip';

type BasemapId = 'dark' | 'light' | 'liberty';

const DENSE_MAP_THRESHOLD = 60;

/**
 * API-key-free OpenFreeMap MapLibre GL vector styles (no API key, no usage limits).
 */
const OPENFREEMAP_STYLES: Record<BasemapId, { label: string; url: string }> = {
  dark: {
    label: 'Dark',
    url: 'https://tiles.openfreemap.org/styles/dark',
  },
  light: {
    label: 'Positron',
    url: 'https://tiles.openfreemap.org/styles/positron',
  },
  liberty: {
    label: 'Liberty',
    url: 'https://tiles.openfreemap.org/styles/liberty',
  },
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPopupHtml(item: TimelineItem): string {
  const color = MEDIA_TYPE_COLORS[item.media.type].hex;
  const badge = getItemBadgeKind(item);
  const summary = item.summary
    ? `<p class="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">${escapeHtml(item.summary)}</p>`
    : '';
  const coords = item.location
    ? `<div class="mt-2 font-mono text-[10px] text-slate-500 dark:text-slate-400">${item.location.lat.toFixed(4)}° N, ${item.location.lng.toFixed(4)}° E</div>`
    : '';

  return `
    <div class="min-w-[210px] max-w-[260px] text-slate-900 dark:text-slate-100">
      <div class="flex items-center justify-between gap-2 mb-1">
        <span class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase" style="background:${color}22;color:${color};border:1px solid ${color}55">${escapeHtml(badge)}</span>
        <span class="font-mono text-[10px] text-slate-500 dark:text-slate-400">${escapeHtml(item.displayDate)}</span>
      </div>
      <div class="text-xs font-semibold text-slate-900 dark:text-white leading-snug">${escapeHtml(item.title)}</div>
      ${summary}
      ${coords}
    </div>
  `;
}

interface SpatialMapProps {
  items: TimelineItem[];
  activeItem: TimelineItem | null;
  theme: AppTheme;
  /** Resolved accent hex/CSS color used for the chronological MapLibre trajectory line. */
  accentColor?: string;
  /** Signals mobile tab visibility so MapLibre cleanly resizes & recenter-flies when revealed. */
  visible?: boolean;
}

export const SpatialMap: React.FC<SpatialMapProps> = ({
  items,
  activeItem,
  theme,
  accentColor = '#6366f1',
  visible = true,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>>(new Map());
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const itemsRef = useRef<TimelineItem[]>(items);
  const activeItemRef = useRef<TimelineItem | null>(activeItem);
  const pitch25DRef = useRef<boolean>(true);
  const accentColorRef = useRef<string>(accentColor);

  const [basemap, setBasemap] = useState<BasemapId>(theme === 'dark' ? 'dark' : 'light');
  const [is25D, setIs25D] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [mapReady, setMapReady] = useState<boolean>(false);
  const [mapInstanceReady, setMapInstanceReady] = useState<boolean>(false);
  const [mapStatus, setMapStatus] = useState<string>('');
  const basemapRef = useRef<BasemapId>(basemap);

  itemsRef.current = items;
  activeItemRef.current = activeItem;
  pitch25DRef.current = is25D;
  basemapRef.current = basemap;
  accentColorRef.current = accentColor;

  // Helper to sync GeoJSON trajectory & polygon footprints onto current map style
  const syncGeoLayers = (map: maplibregl.Map, currentItems: TimelineItem[], currentActiveId?: string) => {
    if (!map.isStyleLoaded()) return;

    const geoItems = currentItems.filter((it) => it.location);
    const isDenseGazetteer = geoItems.length > DENSE_MAP_THRESHOLD;
    const lineCoords = geoItems.map((it) => [it.location!.lng, it.location!.lat]);

    // Omit chronological spiderweb trajectory on dense multi-hundred-place gazetteers
    const trajectoryData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features:
        !isDenseGazetteer && lineCoords.length >= 2
          ? [
              {
                type: 'Feature',
                properties: {},
                geometry: {
                  type: 'LineString',
                  coordinates: lineCoords,
                },
              },
            ]
          : [],
    };

    // Clustered WebGL point layer for dense gazetteers (> 60 geolocated records)
    const densePointData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: isDenseGazetteer
        ? geoItems.map((it) => ({
            type: 'Feature',
            properties: {
              id: it.id,
              title: it.title,
              color: MEDIA_TYPE_COLORS[it.media.type].hex,
            },
            geometry: {
              type: 'Point',
              coordinates: [it.location!.lng, it.location!.lat],
            },
          }))
        : [],
    };

    const footprintData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: currentItems
        .filter((it) => Array.isArray(it.footprint) && it.footprint.length >= 3)
        .map((it) => {
          const ring = [...it.footprint!];
          const first = ring[0];
          const last = ring[ring.length - 1];
          if (first[0] !== last[0] || first[1] !== last[1]) {
            ring.push([...first]);
          }
          return {
            type: 'Feature',
            properties: {
              id: it.id,
              title: it.title,
              color: MEDIA_TYPE_COLORS[it.media.type].hex,
              active: it.id === currentActiveId,
            },
            geometry: {
              type: 'Polygon',
              coordinates: [ring],
            },
          };
        }),
    };

    const trajSource = map.getSource('chrono-trajectory') as maplibregl.GeoJSONSource | undefined;
    if (trajSource) {
      trajSource.setData(trajectoryData);
    } else {
      map.addSource('chrono-trajectory', { type: 'geojson', data: trajectoryData });
      map.addLayer({
        id: 'chrono-trajectory-glow',
        type: 'line',
        source: 'chrono-trajectory',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': accentColorRef.current,
          'line-width': 6,
          'line-opacity': 0.22,
        },
      });
      map.addLayer({
        id: 'chrono-trajectory-line',
        type: 'line',
        source: 'chrono-trajectory',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': accentColorRef.current,
          'line-width': 2.75,
          'line-dasharray': [2.5, 2],
          'line-opacity': 0.95,
        },
      });
    }

    const fpSource = map.getSource('chrono-footprints') as maplibregl.GeoJSONSource | undefined;
    if (fpSource) {
      fpSource.setData(footprintData);
    } else {
      map.addSource('chrono-footprints', { type: 'geojson', data: footprintData });
      map.addLayer({
        id: 'chrono-footprints-fill',
        type: 'fill',
        source: 'chrono-footprints',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['case', ['boolean', ['get', 'active'], false], 0.34, 0.16],
        },
      });
      map.addLayer({
        id: 'chrono-footprints-outline',
        type: 'line',
        source: 'chrono-footprints',
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['case', ['boolean', ['get', 'active'], false], 2.5, 1.25],
          'line-opacity': 0.9,
        },
      });
    }

    const pointsSource = map.getSource('chrono-points') as maplibregl.GeoJSONSource | undefined;
    if (pointsSource) {
      pointsSource.setData(densePointData);
    } else if (isDenseGazetteer) {
      map.addSource('chrono-points', {
        type: 'geojson',
        data: densePointData,
        cluster: true,
        clusterMaxZoom: 9,
        clusterRadius: 42,
      });

      map.addLayer({
        id: 'chrono-points-clusters',
        type: 'circle',
        source: 'chrono-points',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': accentColorRef.current,
          'circle-radius': ['step', ['get', 'point_count'], 15, 15, 20, 50, 26],
          'circle-opacity': 0.88,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      });

      try {
        map.addLayer({
          id: 'chrono-points-cluster-count',
          type: 'symbol',
          source: 'chrono-points',
          filter: ['has', 'point_count'],
          layout: {
            'text-field': ['get', 'point_count_abbreviated'],
            'text-size': 11,
          },
          paint: {
            'text-color': '#ffffff',
          },
        });
      } catch {
        // Fallback cleanly if active map style has no glyph sprites
      }

      map.addLayer({
        id: 'chrono-points-unclustered',
        type: 'circle',
        source: 'chrono-points',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': ['get', 'color'],
          'circle-radius': 6.5,
          'circle-stroke-width': 1.75,
          'circle-stroke-color': '#0f172a',
        },
      });
    }
  };

  const openItemPopup = (map: maplibregl.Map, item: TimelineItem) => {
    if (!item.location) {
      popupRef.current?.remove();
      return;
    }
    if (!popupRef.current) {
      popupRef.current = new maplibregl.Popup({
        closeButton: true,
        closeOnClick: false,
        offset: 18,
        className: 'chrono-popup',
      });
    }
    popupRef.current
      .setLngLat([item.location.lng, item.location.lat])
      .setHTML(buildPopupHtml(item))
      .addTo(map);
  };

  // Initialize MapLibre GL JS instance once (configuring the MapLibre v6 worker if needed)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let cleanupMap: (() => void) | null = null;

    const mountMap = () => {
      if (cancelled) return;

      const initialLoc =
        activeItemRef.current?.location || itemsRef.current.find((i) => i.location)?.location;

      const map = new maplibregl.Map({
        container,
        style: OPENFREEMAP_STYLES[basemapRef.current].url,
        center: initialLoc ? [initialLoc.lng, initialLoc.lat] : [12.4853, 41.8925],
        zoom: initialLoc?.zoom ?? 4.5,
        pitch: pitch25DRef.current ? 55 : 0,
        bearing: initialLoc?.bearing ?? (pitch25DRef.current ? -12 : 0),
        attributionControl: false,
        // Resilience against sandboxed blob: iframe SecurityError
        collectResourceTiming: false,
        transformRequest: (url: string) => ({ url }),
      });

      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

      // Supply a 1x1 transparent fallback for any missing upstream sprite patterns
      // (e.g. OpenFreeMap's optional "wood-pattern") so MapLibre stays warning-free across v5 & v6.
      const registerTransparentFallbackImage = (id: string) => {
        if (!id || typeof map.hasImage !== 'function' || typeof map.addImage !== 'function') return;
        if (!map.hasImage(id)) {
          map.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) });
        }
      };
      if (typeof map.setMissingStyleImageResolver === 'function') {
        map.setMissingStyleImageResolver((id: string) => {
          registerTransparentFallbackImage(id);
        });
      } else {
        map.on('styleimagemissing', (e: { id: string }) => {
          registerTransparentFallbackImage(e.id);
        });
      }

      map.on('load', () => {
        setMapReady(true);
        syncGeoLayers(map, itemsRef.current, activeItemRef.current?.id);
        if (activeItemRef.current?.location) {
          openItemPopup(map, activeItemRef.current);
        }
      });

      map.on('style.load', () => {
        syncGeoLayers(map, itemsRef.current, activeItemRef.current?.id);
      });

      // Register delegated layer listeners once on the Map instance so repeated
      // map.setStyle() calls (basemap/theme toggles) never accumulate duplicate listeners.
      map.on('click', 'chrono-footprints-fill', (e: MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        const clickedId = feature?.properties?.id;
        if (!clickedId) return;
        const found = itemsRef.current.find((it) => it.id === clickedId);
        if (found) {
          emitChronoSelect(found, 'map');
        }
      });

      map.on('click', 'chrono-points-clusters', async (e: MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        const clusterId = feature?.properties?.cluster_id;
        const src = map.getSource('chrono-points') as maplibregl.GeoJSONSource | undefined;
        if (clusterId == null || !src || feature?.geometry?.type !== 'Point') return;
        try {
          const nextZoom = await src.getClusterExpansionZoom(Number(clusterId));
          const coords = feature.geometry.coordinates as [number, number];
          map.easeTo({ center: coords, zoom: nextZoom, duration: 500 });
        } catch {
          // Ignore if source reset mid-animation
        }
      });

      map.on('click', 'chrono-points-unclustered', (e: MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        const clickedId = feature?.properties?.id;
        if (!clickedId) return;
        const found = itemsRef.current.find((it) => it.id === clickedId);
        if (found) {
          emitChronoSelect(found, 'map');
          openItemPopup(map, found);
        }
      });

      for (const layerId of [
        'chrono-footprints-fill',
        'chrono-points-clusters',
        'chrono-points-unclustered',
      ]) {
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = '';
        });
      }

      mapRef.current = map;
      setMapInstanceReady(true);

      const resizeObserver = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect && rect.width > 0 && rect.height > 0) {
          map.resize();
        }
      });
      resizeObserver.observe(container);

      const handleWindowResize = () => {
        if (container.clientWidth > 0 && container.clientHeight > 0) {
          map.resize();
        }
      };
      window.addEventListener('resize', handleWindowResize);

      cleanupMap = () => {
        window.removeEventListener('resize', handleWindowResize);
        resizeObserver.disconnect();
        popupRef.current?.remove();
        popupRef.current = null;
        markersRef.current.forEach(({ marker }) => marker.remove());
        markersRef.current.clear();
        map.remove();
        mapRef.current = null;
      };
    };

    if (needsAsyncMaplibreWorkerInit()) {
      void ensureMaplibreWorkerUrl().finally(mountMap);
    } else {
      mountMap();
    }

    return () => {
      cancelled = true;
      cleanupMap?.();
    };
  }, []);

  // Resize & re-center cleanly when the mobile map tab becomes visible
  useEffect(() => {
    if (!visible) return;
    const map = mapRef.current;
    if (!map) return;
    const raf = requestAnimationFrame(() => {
      map.resize();
      const loc = activeItemRef.current?.location;
      if (loc) {
        map.jumpTo({
          center: [loc.lng, loc.lat],
          zoom: loc.zoom ?? 14,
          pitch: pitch25DRef.current ? (loc.pitch ?? 55) : 0,
          bearing: loc.bearing ?? (pitch25DRef.current ? -15 : 0),
        });
        openItemPopup(map, activeItemRef.current!);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [visible]);

  // Update trajectory accent line color when accentColor prop changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    try {
      if (map.getLayer?.('chrono-trajectory-glow')) {
        map.setPaintProperty?.('chrono-trajectory-glow', 'line-color', accentColor);
      }
      if (map.getLayer?.('chrono-trajectory-line')) {
        map.setPaintProperty?.('chrono-trajectory-line', 'line-color', accentColor);
      }
      if (map.getLayer?.('chrono-points-clusters')) {
        map.setPaintProperty?.('chrono-points-clusters', 'circle-color', accentColor);
      }
    } catch {
      // Ignore if layer is transitioning during style reload
    }
  }, [accentColor]);

  // Sync basemap automatically when global app theme toggles
  const prevThemeRef = useRef<AppTheme>(theme);
  useEffect(() => {
    if (prevThemeRef.current === theme) return;
    prevThemeRef.current = theme;
    const nextBasemap: BasemapId = theme === 'dark' ? 'dark' : 'light';
    setBasemap(nextBasemap);
    mapRef.current?.setStyle(OPENFREEMAP_STYLES[nextBasemap].url);
  }, [theme]);

  // Switch basemap cleanly
  const handleBasemapChange = (next: BasemapId) => {
    setBasemap(next);
    setMapStatus(`Map basemap changed to ${OPENFREEMAP_STYLES[next].label}.`);
    const map = mapRef.current;
    if (map) {
      map.setStyle(OPENFREEMAP_STYLES[next].url);
    }
  };

  // Toggle 2.5D pitch (55 vs 0)
  const handleTogglePitch = () => {
    const next = !is25D;
    setIs25D(next);
    setMapStatus(next ? 'Map switched to 2.5D tilted perspective.' : 'Map switched to flat 2D perspective.');
    const map = mapRef.current;
    if (map) {
      map.easeTo({
        pitch: next ? 55 : 0,
        bearing: next ? -15 : 0,
        duration: 550,
      });
    }
  };

  // Sync fullscreen state & resize MapLibre canvas on enter/exit
  useEffect(() => {
    const handleFsChange = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element | null }).webkitFullscreenElement;
      setIsFullscreen(Boolean(fsEl && sectionRef.current && fsEl === sectionRef.current));
      requestAnimationFrame(() => mapRef.current?.resize());
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    const target = sectionRef.current as
      | (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    if (!target) return;

    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else if (target.requestFullscreen) {
        await target.requestFullscreen();
      } else if (target.webkitRequestFullscreen) {
        await target.webkitRequestFullscreen();
      }
    } catch {
      // Fullscreen request blocked or unsupported
    }
  };

  // Fit all geolocated items in view
  const handleFitBounds = () => {
    const map = mapRef.current;
    if (!map) return;
    const locs = items.filter((it) => it.location);
    if (locs.length === 0) return;
    if (locs.length === 1) {
      const loc = locs[0].location!;
      map.flyTo({ center: [loc.lng, loc.lat], zoom: loc.zoom ?? 13, pitch: is25D ? 55 : 0 });
      return;
    }
    const bounds = new maplibregl.LngLatBounds();
    locs.forEach((it) => bounds.extend([it.location!.lng, it.location!.lat]));
    map.fitBounds(bounds, { padding: 56, maxZoom: 14, duration: 900 });
    setMapStatus(`Map fitted to all ${locs.length} geolocated sites.`);
  };

  // Re-render markers and GeoJSON layers whenever items or activeItem change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Update GeoJSON layers
    syncGeoLayers(map, items, activeItem?.id);

    // Clear old markers
    markersRef.current.forEach(({ marker }) => marker.remove());
    markersRef.current.clear();

    const geoItems = items.filter((it) => it.location);
    const isDenseGazetteer = geoItems.length > DENSE_MAP_THRESHOLD;

    // On dense gazetteers (>60 sites), WebGL clustered layers render all points at 60fps
    // while a single highlighted DOM marker keeps the active record crisp and focusable.
    const markerTargets = isDenseGazetteer
      ? items
          .map((item, index) => ({ item, index }))
          .filter(({ item }) => item.location && activeItem?.id === item.id)
      : items
          .map((item, index) => ({ item, index }))
          .filter(({ item }) => Boolean(item.location));

    // Create color-coded DOM markers
    markerTargets.forEach(({ item, index }) => {
      if (!item.location) return;
      const color = MEDIA_TYPE_COLORS[item.media.type].hex;
      const isActive = activeItem?.id === item.id;

      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute(
        'aria-label',
        `${item.title}, ${item.displayDate}${isActive ? ' (selected)' : ''}`,
      );
      el.setAttribute('aria-pressed', String(isActive));
      el.className = 'chrono-map-marker group relative flex items-center justify-center';
      el.style.width = isActive ? '32px' : '24px';
      el.style.height = isActive ? '32px' : '24px';
      el.style.borderRadius = '9999px';
      el.style.backgroundColor = isActive ? color : '#0f172a';
      el.style.border = `2.5px solid ${color}`;
      el.style.color = isActive ? '#020617' : color;
      el.style.boxShadow = isActive
        ? `0 0 0 6px ${color}33, 0 4px 16px rgba(0,0,0,0.65)`
        : '0 2px 10px rgba(0,0,0,0.55)';
      el.style.fontSize = '10px';
      el.style.fontWeight = '700';
      el.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
      el.style.cursor = 'pointer';
      el.style.transition = 'transform 180ms ease, box-shadow 180ms ease';
      el.textContent = String(index + 1);

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        emitChronoSelect(item, 'map');
        openItemPopup(map, item);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([item.location.lng, item.location.lat])
        .addTo(map);

      markersRef.current.set(item.id, { marker, el });
    });
  }, [items, activeItem?.id, mapReady, mapInstanceReady]);

  // Bidirectional Event Bus listener with strict loop prevention
  useEffect(() => {
    return onChronoSelect(({ item, source }) => {
      const map = mapRef.current;
      if (!map) return;

      // Update footprint active highlight immediately
      syncGeoLayers(map, itemsRef.current, item.id);

      if (source !== 'map') {
        if (item.location) {
          map.flyTo({
            center: [item.location.lng, item.location.lat],
            zoom: item.location.zoom ?? 14,
            pitch: pitch25DRef.current ? (item.location.pitch ?? 55) : 0,
            bearing: item.location.bearing ?? (pitch25DRef.current ? -15 : 0),
            speed: 1.4,
            curve: 1.35,
            essential: true,
          });
          openItemPopup(map, item);
        } else {
          popupRef.current?.remove();
        }
      } else {
        // source === 'map': open popup only, NEVER re-trigger map.flyTo
        openItemPopup(map, item);
      }
    });
  }, []);

  const geolocatedCount = items.filter((i) => i.location).length;

  return (
    <section
      ref={sectionRef}
      aria-label="Spatial Map Stage"
      className="relative h-full w-full overflow-hidden bg-slate-100 dark:bg-slate-950 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800/90"
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Polite live announcer for map perspective, basemap, and bounds updates */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {mapStatus}
      </div>

      {/* Unified Top Map HUD Bar: hides duplicate Spatial Stage pill on < lg (mobile tab already shows count) and keeps controls single-row on mobile */}
      <div className="pointer-events-none absolute inset-x-2 sm:inset-x-3 top-2 sm:top-3 z-10 flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left Map Status Pill (desktop split-screen only; mobile tab switcher above already shows Spatial Map + site count) */}
        <div className="pointer-events-auto hidden lg:flex shrink-0 items-center gap-2 rounded-lg border border-slate-600/90 bg-slate-950/95 px-2.5 py-1.5 text-xs text-slate-100 backdrop-blur-md shadow-xl">
          <Compass className="h-3.5 w-3.5 shrink-0 text-indigo-300" aria-hidden="true" />
          <span className="font-semibold text-white whitespace-nowrap">Spatial Stage</span>
          <span className="text-slate-400" aria-hidden="true">·</span>
          <span className="font-mono text-[11px] font-medium text-slate-200 whitespace-nowrap">
            {geolocatedCount} {geolocatedCount === 1 ? 'site' : 'sites'}
          </span>
        </div>

        {/* Top-Right Basemap & 2.5D Controls */}
        <div
          role="toolbar"
          aria-label="Spatial map controls"
          className="pointer-events-auto ml-auto flex flex-wrap items-center justify-end gap-1 sm:gap-1.5"
        >
          <div
            role="group"
            aria-label="Basemap layer selector"
            className="flex items-center rounded-lg border border-slate-600/90 bg-slate-950/95 p-0.5 backdrop-blur-md shadow-xl"
          >
            <Layers className="hidden sm:block ml-1.5 mr-1 h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />
            {(['dark', 'light', 'liberty'] as BasemapId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={basemap === id}
                onClick={() => handleBasemapChange(id)}
                className={`min-h-7 rounded-md px-1.5 sm:px-2 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide transition ${
                  basemap === id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {OPENFREEMAP_STYLES[id].label}
              </button>
            ))}
          </div>

          <Tooltip content="Toggle 2.5D tilted perspective (55° pitch vs flat 0°)" placement="bottom" align="end">
            <button
              type="button"
              aria-pressed={is25D}
              onClick={handleTogglePitch}
              className={`flex min-h-7 items-center gap-1 rounded-lg border px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold backdrop-blur-md shadow-xl transition ${
                is25D
                  ? 'border-indigo-400 bg-indigo-600 text-white hover:bg-indigo-500'
                  : 'border-slate-600/90 bg-slate-950/95 text-slate-100 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Mountain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="sm:hidden whitespace-nowrap">{is25D ? '2.5D' : '2D'}</span>
              <span className="hidden sm:inline whitespace-nowrap">{is25D ? '2.5D · 55°' : '2D · 0°'}</span>
            </button>
          </Tooltip>

          <Tooltip content="Fit full expedition trajectory into map view" placement="bottom" align="end">
            <button
              type="button"
              onClick={handleFitBounds}
              aria-label="Fit full expedition trajectory"
              className="flex min-h-7 min-w-7 items-center justify-center rounded-lg border border-slate-600/90 bg-slate-950/95 p-1.5 text-slate-100 backdrop-blur-md shadow-xl transition hover:bg-slate-800 hover:text-white"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </Tooltip>

          <Tooltip content={isFullscreen ? 'Exit map fullscreen' : 'Expand map to fullscreen'} placement="bottom" align="end">
            <button
              type="button"
              aria-pressed={isFullscreen}
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Exit map fullscreen' : 'View map fullscreen'}
              className={`flex min-h-7 min-w-7 items-center justify-center rounded-lg border p-1.5 backdrop-blur-md shadow-xl transition ${
                isFullscreen
                  ? 'border-indigo-400 bg-indigo-600 text-white hover:bg-indigo-500'
                  : 'border-slate-600/90 bg-slate-950/95 text-slate-100 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {isFullscreen ? (
                <Minimize className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Missing coordinates banner when active item has no location */}
      {activeItem && !activeItem.location && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute bottom-12 left-1/2 z-10 -translate-x-1/2 rounded-full border border-amber-500/40 bg-slate-950/90 px-3 py-1 text-[11px] text-amber-300 backdrop-blur-md shadow-lg"
        >
          Active record has no spatial coordinates
        </div>
      )}
    </section>
  );
};
