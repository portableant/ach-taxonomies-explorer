import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Captions,
  CheckCircle2,
  FileSpreadsheet,
  FileUp,
  Globe,
  Layers,
  Loader2,
  MapPin,
  PlusCircle,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { ChronoDataset, ChronoPresetOption, MediaType, TimelineItem } from '../types';
import {
  formatDateRange,
  inferMediaType,
  ingestFromUrl,
  ingestPayload,
  normalizeWebVtt,
  parseFlexibleDate,
  parseLinkedPlaces,
  parseWktSpatial,
  type IngestOptions,
} from '../adapters';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { Tooltip } from './Tooltip';

interface IngestionModalProps {
  open: boolean;
  onClose: () => void;
  onDatasetLoaded: (dataset: ChronoDataset, mode?: 'replace' | 'append') => void;
  presets?: ChronoPresetOption[];
  pasteSamples?: Array<{ label: string; content: string }>;
  sampleUrls?: Array<{ label: string; url: string }>;
}

type ModalTab = 'presets' | 'paste' | 'url' | 'add' | 'file';
type AddItemType = MediaType | 'auto' | 'linked-places';

const LINKED_PASTS_URL_RE =
  /\.geojson(?:[?#]|$)|linkedplaces|linked-places|locolligo|pleiades\.stoa\.org|whgazetteer\.org/i;

export const IngestionModal: React.FC<IngestionModalProps> = ({
  open,
  onClose,
  onDatasetLoaded,
  presets = [],
  pasteSamples = [],
  sampleUrls = [],
}) => {
  const hasPresets = presets.length > 0;
  const [tab, setTab] = useState<ModalTab>(hasPresets ? 'presets' : 'paste');
  const [ingestMode, setIngestMode] = useState<'replace' | 'append'>('replace');
  const [formatHint, setFormatHint] = useState<IngestOptions['formatHint']>('auto');
  const [pasteText, setPasteText] = useState<string>(pasteSamples[0]?.content ?? '');
  const [remoteUrl, setRemoteUrl] = useState<string>(sampleUrls[0]?.url ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add Single Item form state
  const [singleTitle, setSingleTitle] = useState('');
  const [singleType, setSingleType] = useState<AddItemType>('auto');
  const [singleUrl, setSingleUrl] = useState('');
  const [singleTargetId, setSingleTargetId] = useState('');
  const [singleStart, setSingleStart] = useState('1900');
  const [singleEnd, setSingleEnd] = useState('');
  const [singleLat, setSingleLat] = useState('');
  const [singleLng, setSingleLng] = useState('');
  const [singleWkt, setSingleWkt] = useState('');
  const [singleSummary, setSingleSummary] = useState('');
  const [singleMimeType, setSingleMimeType] = useState('');
  const [singlePosterUrl, setSinglePosterUrl] = useState('');
  const [singleVttUrl, setSingleVttUrl] = useState('');
  const [singleVttContent, setSingleVttContent] = useState('');
  // Linked Pasts / Linked Places fields
  const [singleLpTypeLabel, setSingleLpTypeLabel] = useState('');
  const [singleLpTypeUri, setSingleLpTypeUri] = useState('');
  const [singleLpCertainty, setSingleLpCertainty] = useState<'certain' | 'less-certain' | 'uncertain'>('certain');
  const [singleLpToponyms, setSingleLpToponyms] = useState('');
  const [singleLpLinkUrl, setSingleLpLinkUrl] = useState('');
  const [singleLpLinkRelation, setSingleLpLinkRelation] = useState<'seeAlso' | 'closeMatch' | 'sameAs' | 'subjectOf'>('seeAlso');
  const [singleLpJson, setSingleLpJson] = useState('');

  const isLinkedPlacesAddItem =
    singleType === 'linked-places' ||
    (singleType === 'auto' && LINKED_PASTS_URL_RE.test(singleUrl.trim()));
  const effectiveAddType: MediaType =
    singleType === 'linked-places'
      ? 'map'
      : singleType === 'auto'
        ? inferMediaType(undefined, singleUrl, singleMimeType || undefined)
        : singleType;
  const isAvAddItem = !isLinkedPlacesAddItem && (singleType === 'av' || effectiveAddType === 'av');
  const hasInlineLpJson = isLinkedPlacesAddItem && singleLpJson.trim().length > 0;

  const modalDialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap({
    open,
    containerRef: modalDialogRef,
    onClose,
    initialFocusRef: closeButtonRef,
  });

  useEffect(() => {
    if (!hasPresets && tab === 'presets') {
      setTab('paste');
    }
  }, [hasPresets, tab]);

  if (!open) return null;

  const handleLoadPreset = (preset: ChronoPresetOption) => {
    setError(null);
    try {
      const ds = preset.load();
      onDatasetLoaded(ds, 'replace');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePasteIngest = () => {
    setError(null);
    try {
      const ds = ingestPayload(pasteText, { formatHint });
      onDatasetLoaded(ds, ingestMode);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleUrlIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const ds = await ingestFromUrl(remoteUrl, formatHint);
      onDatasetLoaded(ds, ingestMode);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const resetSingleItemForm = () => {
    setSingleTitle('');
    setSingleType('auto');
    setSingleUrl('');
    setSingleTargetId('');
    setSingleEnd('');
    setSingleLat('');
    setSingleLng('');
    setSingleWkt('');
    setSingleSummary('');
    setSingleMimeType('');
    setSinglePosterUrl('');
    setSingleVttUrl('');
    setSingleVttContent('');
    setSingleLpTypeLabel('');
    setSingleLpTypeUri('');
    setSingleLpCertainty('certain');
    setSingleLpToponyms('');
    setSingleLpLinkUrl('');
    setSingleLpLinkRelation('seeAlso');
    setSingleLpJson('');
  };

  const handleAddSingleItem = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Linked Pasts / Linked Places GeoJSON path (raw Feature/FeatureCollection paste OR structured form)
    if (isLinkedPlacesAddItem) {
      if (singleLpJson.trim()) {
        try {
          const parsedJson = JSON.parse(singleLpJson.trim());
          const lpDataset = parseLinkedPlaces(
            parsedJson,
            singleUrl.trim() || undefined,
            singleTitle.trim() || 'Linked Pasts Place',
          );
          if (singleTitle.trim() && lpDataset.items.length === 1) {
            lpDataset.items[0] = { ...lpDataset.items[0], title: singleTitle.trim() };
          }
          if (singleSummary.trim() && lpDataset.items.length === 1) {
            lpDataset.items[0] = { ...lpDataset.items[0], summary: singleSummary.trim() };
          }
          onDatasetLoaded(lpDataset, ingestMode);
          resetSingleItemForm();
          onClose();
          return;
        } catch (err) {
          setError(
            `Invalid Linked Places GeoJSON: ${err instanceof Error ? err.message : String(err)}`,
          );
          return;
        }
      }

      if (!singleTitle.trim()) {
        setError('Please enter a place title (or paste a Linked Places GeoJSON Feature).');
        return;
      }

      const parsedStart = parseFlexibleDate(singleStart);
      if (!parsedStart) {
        setError('Please enter a valid start date (e.g. >=657, 1892, or 450 BCE).');
        return;
      }
      const parsedEnd = singleEnd.trim() ? parseFlexibleDate(singleEnd) : null;

      let geometry: Record<string, unknown> | null = null;
      if (singleWkt.trim()) {
        const wktSpatial = parseWktSpatial(singleWkt.trim());
        if (wktSpatial.footprint && wktSpatial.footprint.length >= 3) {
          const ring = [...wktSpatial.footprint];
          if (
            ring[0][0] !== ring[ring.length - 1][0] ||
            ring[0][1] !== ring[ring.length - 1][1]
          ) {
            ring.push([...ring[0]]);
          }
          geometry = {
            type: 'Polygon',
            coordinates: [ring],
            certainty: singleLpCertainty,
          };
        } else if (wktSpatial.location) {
          geometry = {
            type: 'Point',
            coordinates: [wktSpatial.location.lng, wktSpatial.location.lat],
            certainty: singleLpCertainty,
          };
        }
      }

      const latNum = singleLat.trim() !== '' ? Number(singleLat) : NaN;
      const lngNum = singleLng.trim() !== '' ? Number(singleLng) : NaN;
      if (Number.isFinite(latNum) && Number.isFinite(lngNum)) {
        geometry = {
          type: 'Point',
          coordinates: [lngNum, latNum],
          certainty: singleLpCertainty,
        };
      }

      const names = singleLpToponyms
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean)
        .map((toponym) => ({ toponym }));

      const types =
        singleLpTypeLabel.trim() || singleLpTypeUri.trim()
          ? [
              {
                ...(singleLpTypeUri.trim() ? { identifier: singleLpTypeUri.trim() } : {}),
                label: singleLpTypeLabel.trim() || singleLpTypeUri.trim(),
                ...(singleLpTypeLabel.trim() ? { sourceLabels: [singleLpTypeLabel.trim()] } : {}),
              },
            ]
          : undefined;

      const links: Array<{ identifier: string; type: string }> = [];
      if (singleLpLinkUrl.trim()) {
        links.push({ identifier: singleLpLinkUrl.trim(), type: singleLpLinkRelation });
      }
      if (singleUrl.trim() && /^https?:\/\//i.test(singleUrl.trim()) && singleUrl.trim() !== singleLpLinkUrl.trim()) {
        links.push({ identifier: singleUrl.trim(), type: 'seeAlso' });
      }

      const lpFeature: Record<string, unknown> = {
        '@context': 'https://linkedpasts.org/assets/linkedplaces-context-v1.1.jsonld',
        type: 'Feature',
        '@id': singleUrl.trim() || `urn:chronomanifest:linkedplaces:${Date.now()}`,
        properties: {
          title: singleTitle.trim(),
          when: singleStart.trim(),
          ...(singleEnd.trim() ? { end: singleEnd.trim() } : {}),
          ...(singleSummary.trim() ? { description: singleSummary.trim() } : {}),
        },
        ...(names.length > 0 ? { names } : {}),
        ...(types ? { types } : {}),
        when: {
          timespans: [
            {
              start: { in: singleStart.trim() },
              ...(parsedEnd ? { end: { in: singleEnd.trim() } } : {}),
            },
          ],
          label:
            parsedEnd && parsedEnd.start > parsedStart.start
              ? formatDateRange(parsedStart.start, parsedEnd.start)
              : parsedStart.displayDate,
        },
        geometry,
        ...(links.length > 0 ? { links } : {}),
      };

      const lpDataset = parseLinkedPlaces(lpFeature, singleUrl.trim() || undefined, singleTitle.trim());
      onDatasetLoaded(lpDataset, ingestMode);
      resetSingleItemForm();
      onClose();
      return;
    }

    if (!singleTitle.trim()) {
      setError('Please enter a title for the timeline item.');
      return;
    }

    const parsedStart = parseFlexibleDate(singleStart);
    if (!parsedStart) {
      setError('Please enter a valid start date (e.g. 1892, 1892-06-15, or 450 BCE).');
      return;
    }
    const parsedEnd = singleEnd.trim() ? parseFlexibleDate(singleEnd) : null;

    let location: TimelineItem['location'];
    let footprint: TimelineItem['footprint'];

    if (singleWkt.trim()) {
      const wktSpatial = parseWktSpatial(singleWkt.trim());
      location = wktSpatial.location;
      footprint = wktSpatial.footprint;
    }

    const latNum = singleLat.trim() !== '' ? Number(singleLat) : NaN;
    const lngNum = singleLng.trim() !== '' ? Number(singleLng) : NaN;
    if (Number.isFinite(latNum) && Number.isFinite(lngNum)) {
      location = { lng: lngNum, lat: latNum, zoom: 14, pitch: 55 };
    }

    const resolvedType: MediaType = effectiveAddType;

    if (resolvedType === 'av' && !singleUrl.trim()) {
      setError('Please enter a remote video or audio URL for an AV item.');
      return;
    }

    const normalizedVtt = resolvedType === 'av' ? normalizeWebVtt(singleVttContent) : undefined;

    const endMs =
      parsedEnd && parsedEnd.start > parsedStart.start ? parsedEnd.start : parsedStart.end;

    const newItem: TimelineItem = {
      id: `custom-${Date.now()}`,
      title: singleTitle.trim(),
      displayDate:
        parsedStart && !parsedEnd
          ? parsedStart.displayDate
          : formatDateRange(parsedStart.start, endMs),
      start: parsedStart.start,
      end: endMs,
      summary: singleSummary.trim() || undefined,
      location,
      footprint,
      media: {
        type: resolvedType,
        sourceUrl: singleUrl.trim(),
        targetId: singleTargetId.trim() || undefined,
        ...(resolvedType === 'av'
          ? {
              ...(singleMimeType.trim() ? { mimeType: singleMimeType.trim() } : {}),
              ...(singlePosterUrl.trim() ? { posterUrl: singlePosterUrl.trim() } : {}),
              ...(singleVttUrl.trim() ? { vttUrl: singleVttUrl.trim() } : {}),
              ...(normalizedVtt ? { vttContent: normalizedVtt } : {}),
            }
          : {}),
      },
      raw: {
        __sourceFormat: resolvedType === 'linked-art' ? 'linked-art' : 'json',
        ...(resolvedType === 'linked-art'
          ? {
              '@context': 'https://linked.art/ns/v1/linked-art.json',
              id: singleUrl.trim() || `urn:chronomanifest:item:${Date.now()}`,
              type: 'HumanMadeObject',
              _label: singleTitle.trim(),
            }
          : {}),
        ...(singleWkt.trim() ? { navPlaceWkt: singleWkt.trim() } : {}),
      },
    };

    const singleDataset: ChronoDataset = {
      id: `custom-${Date.now()}`,
      title: 'Custom Multi-Modal Timeline',
      subtitle: '1 record',
      format: 'mixed',
      items: [newItem],
    };

    onDatasetLoaded(singleDataset, ingestMode);
    resetSingleItemForm();
    onClose();
  };

  const handleLpFileLoad = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      setSingleLpJson(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      e.target.value = '';
    }
  };

  const handleVttFileLoad = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      setSingleVttContent(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      e.target.value = '';
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const guessedFormat: IngestOptions['formatHint'] = file.name.toLowerCase().endsWith('.csv')
        ? 'csv'
        : 'auto';
      const ds = ingestPayload(text, {
        title: file.name.replace(/\.(json|jsonld|csv)$/i, ''),
        formatHint: guessedFormat,
      });
      onDatasetLoaded(ds, ingestMode);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const tabs: Array<{ id: ModalTab; label: string; icon: typeof Sparkles }> = [
    ...(hasPresets ? [{ id: 'presets' as const, label: 'Presets', icon: Sparkles }] : []),
    { id: 'paste', label: 'Paste Set', icon: FileSpreadsheet },
    { id: 'url', label: 'Fetch URL', icon: Globe },
    { id: 'add', label: 'Add Item', icon: PlusCircle },
    { id: 'file', label: 'Upload', icon: FileUp },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
      />

      <div
        ref={modalDialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="chrono-ingest-title"
        aria-describedby="chrono-ingest-desc"
        tabIndex={-1}
        className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-500/40"
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="chrono-ingest-title"
                className="text-sm font-semibold text-slate-900 dark:text-white"
              >
                Ingest Cultural Heritage Dataset
              </h2>
              <p id="chrono-ingest-desc" className="text-[11px] text-slate-600 dark:text-slate-400">
                Supports IIIF Presentation 2/3, Linked Art JSON-LD, CSV, Normalized JSON, or adding items one by one
              </p>
            </div>
          </div>
          <Tooltip content="Close modal (Escape)" placement="bottom" align="end">
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close dataset ingestion modal"
              className="flex min-h-8 min-w-8 items-center justify-center rounded-lg p-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-5 pt-2">
          <div
            role="tablist"
            aria-label="Ingestion methods"
            onKeyDown={(e) => {
              const currentIndex = tabs.findIndex((t) => t.id === tab);
              if (currentIndex === -1) return;
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
                e.preventDefault();
                const nextIndex =
                  e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? tabs.length - 1
                      : (currentIndex + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
                const nextTab = tabs[nextIndex].id;
                setTab(nextTab);
                if (nextTab === 'add') setIngestMode('append');
                setError(null);
              }
            }}
            className="flex items-center gap-1 overflow-x-auto no-scrollbar"
          >
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                id={`chrono-ingest-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={tab === id}
                aria-controls={`chrono-ingest-panel-${id}`}
                onClick={() => {
                  setTab(id);
                  if (id === 'add') setIngestMode('append');
                  setError(null);
                }}
                className={`flex min-h-9 shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition ${
                  tab === id
                    ? 'border-indigo-600 dark:border-indigo-400 font-semibold text-slate-950 dark:text-white'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Replace vs Append Mode Toggle (shown on Paste, URL, Add Item, File) */}
          {tab !== 'presets' && (
            <div
              role="group"
              aria-label="Import mode"
              className="mb-1.5 flex shrink-0 items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5 text-[10px] font-semibold"
            >
              <button
                type="button"
                aria-pressed={ingestMode === 'replace'}
                onClick={() => setIngestMode('replace')}
                className={`min-h-6 rounded-md px-2.5 py-0.5 transition ${
                  ingestMode === 'replace'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Replace
              </button>
              <button
                type="button"
                aria-pressed={ingestMode === 'append'}
                onClick={() => setIngestMode('append')}
                className={`min-h-6 rounded-md px-2.5 py-0.5 transition ${
                  ingestMode === 'append'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Append
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div
          id={`chrono-ingest-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`chrono-ingest-tab-${tab}`}
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'presets' && hasPresets && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleLoadPreset(preset)}
                  className="group flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-4 text-left transition hover:border-indigo-500/70 hover:bg-white dark:hover:bg-slate-900 shadow-xs"
                >
                  <span
                    className={`self-start rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      preset.accentClass ||
                      'text-indigo-700 dark:text-indigo-300 border-indigo-500/40 bg-indigo-500/10'
                    }`}
                  >
                    {preset.badge}
                  </span>
                  <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-200">
                    {preset.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {preset.description}
                  </p>
                </button>
              ))}
            </div>
          )}

          {tab === 'paste' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {pasteSamples.length > 0 ? (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>Load sample into editor:</span>
                    {pasteSamples.map((sample) => (
                      <button
                        key={sample.label}
                        type="button"
                        onClick={() => {
                          setPasteText(sample.content);
                          setFormatHint('auto');
                          setError(null);
                        }}
                        className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 px-2 py-0.5 text-[11px] text-slate-700 dark:text-slate-300 hover:border-indigo-500 hover:text-slate-950 dark:hover:text-white"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Paste IIIF, Linked Art JSON-LD, Linked Places GeoJSON, CSV, or Normalized JSON:
                  </span>
                )}

                <select
                  aria-label="Input format hint"
                  value={formatHint}
                  onChange={(e) => setFormatHint(e.target.value as IngestOptions['formatHint'])}
                  className="min-h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 focus:border-indigo-500"
                >
                  <option value="auto">Auto-detect format</option>
                  <option value="iiif">IIIF Presentation 2/3</option>
                  <option value="linked-art">Linked Art JSON-LD</option>
                  <option value="linked-places">Linked Places GeoJSON (Peripleo)</option>
                  <option value="csv">CSV Tabular</option>
                  <option value="json">Normalized JSON</option>
                </select>
              </div>

              <textarea
                aria-label="Dataset payload text"
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={11}
                spellCheck={false}
                placeholder="Paste IIIF Manifest JSON, Linked Art JSON-LD, mixed CSV rows, or TimelineItem[] JSON..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 p-3 font-mono text-xs text-slate-900 dark:text-slate-200 focus:border-indigo-500"
              />

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tip: Switch to <strong>Append</strong> above to merge multiple pasted sources into one timeline.
                </span>
                <button
                  type="button"
                  onClick={handlePasteIngest}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-indigo-500"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {ingestMode === 'append' ? 'Append to Timeline' : 'Replace Timeline'}
                </button>
              </div>
            </div>
          )}

          {tab === 'url' && (
            <form onSubmit={handleUrlIngest} className="space-y-4">
              <div>
                <label
                  htmlFor="chrono-ingest-remote-url"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Remote Manifest / Linked Art / CSV / JSON URL (CORS-enabled)
                </label>
                <input
                  id="chrono-ingest-remote-url"
                  type="url"
                  required
                  value={remoteUrl}
                  onChange={(e) => setRemoteUrl(e.target.value)}
                  placeholder="https://example.org/iiif/manifest.json"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                />
              </div>

              {sampleUrls.length > 0 && (
                <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Quick CORS test URLs:</span>
                  {sampleUrls.map((entry) => (
                    <button
                      key={entry.url}
                      type="button"
                      onClick={() => setRemoteUrl(entry.url)}
                      className="underline decoration-slate-400 dark:decoration-slate-600 hover:text-sky-600 dark:hover:text-sky-300"
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Globe className="h-4 w-4" />
                  )}
                  <span>
                    {loading
                      ? 'Fetching & Normalizing…'
                      : ingestMode === 'append'
                        ? 'Fetch & Append'
                        : 'Fetch & Replace'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {tab === 'add' && (
            <form onSubmit={handleAddSingleItem} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="chrono-add-title"
                    className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Title *
                  </label>
                  <input
                    id="chrono-add-title"
                    type="text"
                    required={!hasInlineLpJson}
                    value={singleTitle}
                    onChange={(e) => setSingleTitle(e.target.value)}
                    placeholder="e.g., Bronze Age Axe Scan or Archival Folio"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="chrono-add-type"
                    className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Resource Type
                  </label>
                  <select
                    id="chrono-add-type"
                    value={singleType}
                    onChange={(e) => setSingleType(e.target.value as AddItemType)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                  >
                    <option value="auto">Auto-detect from URL</option>
                    <option value="iiif">IIIF Manifest</option>
                    <option value="3d">3D Model (.glb / .gltf)</option>
                    <option value="av">Audio / Video (AV)</option>
                    <option value="linked-art">Linked Art (JSON-LD)</option>
                    <option value="linked-places">Linked Pasts / Linked Places (GeoJSON)</option>
                    <option value="map">Map / CSV Point</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="chrono-add-url"
                    className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Resource URL (IIIF manifest, .glb, remote video/YouTube/audio, or Linked Art URI)
                  </label>
                  <input
                    id="chrono-add-url"
                    type="text"
                    value={singleUrl}
                    onChange={(e) => setSingleUrl(e.target.value)}
                    placeholder="https://.../manifest.json or https://.../video.mp4"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="chrono-add-target"
                    className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Target / Fragment (optional)
                  </label>
                  <input
                    id="chrono-add-target"
                    type="text"
                    value={singleTargetId}
                    onChange={(e) => setSingleTargetId(e.target.value)}
                    placeholder="#xywh=... or #t=0,10"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                  />
                </div>
              </div>

              {isAvAddItem && (
                <fieldset className="space-y-3 rounded-xl border border-rose-500/30 bg-rose-500/5 dark:bg-rose-500/10 p-3.5">
                  <legend className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                    <Captions className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Video / Audio &amp; WebVTT Captions</span>
                  </legend>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="chrono-add-mime"
                        className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Media Format / MIME Type (optional)
                      </label>
                      <select
                        id="chrono-add-mime"
                        value={singleMimeType}
                        onChange={(e) => setSingleMimeType(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                      >
                        <option value="">Auto-detect from URL</option>
                        <option value="video/mp4">Video — MP4 (video/mp4)</option>
                        <option value="video/webm">Video — WebM (video/webm)</option>
                        <option value="video/ogg">Video — Ogg (video/ogg)</option>
                        <option value="video/quicktime">Video — QuickTime (video/quicktime)</option>
                        <option value="audio/mpeg">Audio — MP3 (audio/mpeg)</option>
                        <option value="audio/wav">Audio — WAV (audio/wav)</option>
                        <option value="audio/ogg">Audio — Ogg (audio/ogg)</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="chrono-add-poster"
                        className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Poster Image URL (optional)
                      </label>
                      <input
                        id="chrono-add-poster"
                        type="url"
                        value={singlePosterUrl}
                        onChange={(e) => setSinglePosterUrl(e.target.value)}
                        placeholder="https://.../poster.jpg"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="chrono-add-vtt-url"
                      className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Remote WebVTT Captions URL (optional)
                    </label>
                    <input
                      id="chrono-add-vtt-url"
                      type="url"
                      value={singleVttUrl}
                      onChange={(e) => setSingleVttUrl(e.target.value)}
                      placeholder="https://.../captions.vtt"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="chrono-add-vtt-content"
                        className="block text-[11px] font-medium text-slate-700 dark:text-slate-300"
                      >
                        Inline WebVTT Content (optional)
                      </label>
                      <label
                        htmlFor="chrono-add-vtt-file"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:text-slate-300 transition hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300"
                      >
                        <Upload className="h-3 w-3" aria-hidden="true" />
                        <span>Load .vtt file</span>
                        <input
                          id="chrono-add-vtt-file"
                          type="file"
                          accept=".vtt,.srt,text/vtt,text/plain"
                          onChange={handleVttFileLoad}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <textarea
                      id="chrono-add-vtt-content"
                      rows={4}
                      spellCheck={false}
                      value={singleVttContent}
                      onChange={(e) => setSingleVttContent(e.target.value)}
                      placeholder={`WEBVTT\n\n00:00.000 --> 00:05.000\nOpening field notes and site introduction.`}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                    />
                    <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                      Paste WebVTT (or SRT) cues directly or upload a <code>.vtt</code> file. The{' '}
                      <code>WEBVTT</code> header is added automatically if omitted.
                    </p>
                  </div>
                </fieldset>
              )}

              {isLinkedPlacesAddItem && (
                <fieldset className="space-y-3 rounded-xl border border-teal-500/30 bg-teal-500/5 dark:bg-teal-500/10 p-3.5">
                  <legend className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Linked Pasts / Linked Places (GeoJSON)</span>
                  </legend>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="chrono-add-lp-type-label"
                        className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Place Type Label (optional)
                      </label>
                      <input
                        id="chrono-add-lp-type-label"
                        type="text"
                        value={singleLpTypeLabel}
                        onChange={(e) => setSingleLpTypeLabel(e.target.value)}
                        placeholder="e.g., Monastery, Roman Fort"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="chrono-add-lp-type-uri"
                        className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Place Type URI / Getty AAT (optional)
                      </label>
                      <input
                        id="chrono-add-lp-type-uri"
                        type="url"
                        value={singleLpTypeUri}
                        onChange={(e) => setSingleLpTypeUri(e.target.value)}
                        placeholder="http://vocab.getty.edu/aat/300443474"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="chrono-add-lp-certainty"
                        className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Location Certainty
                      </label>
                      <select
                        id="chrono-add-lp-certainty"
                        value={singleLpCertainty}
                        onChange={(e) =>
                          setSingleLpCertainty(
                            e.target.value as 'certain' | 'less-certain' | 'uncertain',
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                      >
                        <option value="certain">Certain</option>
                        <option value="less-certain">Less certain</option>
                        <option value="uncertain">Uncertain</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="chrono-add-lp-toponyms"
                        className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Alternate Toponyms / Names (comma-separated, optional)
                      </label>
                      <input
                        id="chrono-add-lp-toponyms"
                        type="text"
                        value={singleLpToponyms}
                        onChange={(e) => setSingleLpToponyms(e.target.value)}
                        placeholder="e.g., Streoneshalh, Whitby"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="chrono-add-lp-link"
                        className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Gazetteer / Reference Link URI (optional)
                      </label>
                      <input
                        id="chrono-add-lp-link"
                        type="url"
                        value={singleLpLinkUrl}
                        onChange={(e) => setSingleLpLinkUrl(e.target.value)}
                        placeholder="https://en.wikipedia.org/wiki/Whitby_Abbey"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="chrono-add-lp-rel"
                        className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Link Relation
                      </label>
                      <select
                        id="chrono-add-lp-rel"
                        value={singleLpLinkRelation}
                        onChange={(e) =>
                          setSingleLpLinkRelation(
                            e.target.value as 'seeAlso' | 'closeMatch' | 'sameAs' | 'subjectOf',
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                      >
                        <option value="seeAlso">seeAlso</option>
                        <option value="closeMatch">closeMatch</option>
                        <option value="sameAs">sameAs</option>
                        <option value="subjectOf">subjectOf</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="chrono-add-lp-json"
                        className="block text-[11px] font-medium text-slate-700 dark:text-slate-300"
                      >
                        Or Paste Linked Places GeoJSON Feature (optional)
                      </label>
                      <label
                        htmlFor="chrono-add-lp-file"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:text-slate-300 transition hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300"
                      >
                        <Upload className="h-3 w-3" aria-hidden="true" />
                        <span>Load .geojson</span>
                        <input
                          id="chrono-add-lp-file"
                          type="file"
                          accept=".geojson,.json,.jsonld,application/geo+json,application/json"
                          onChange={handleLpFileLoad}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <textarea
                      id="chrono-add-lp-json"
                      rows={3}
                      spellCheck={false}
                      value={singleLpJson}
                      onChange={(e) => setSingleLpJson(e.target.value)}
                      placeholder='{"type":"Feature","@id":"https://w3id.org/locolligo/early-monasteries/12","properties":{"title":"Whitby","when":">=657"},"geometry":{"type":"Point","coordinates":[-0.608,54.489]}}'
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                    />
                  </div>
                </fieldset>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label
                    htmlFor="chrono-add-start"
                    className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Start Date *
                  </label>
                  <input
                    id="chrono-add-start"
                    type="text"
                    required={!hasInlineLpJson}
                    value={singleStart}
                    onChange={(e) => setSingleStart(e.target.value)}
                    placeholder="1892, >=657, or 450 BCE"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="chrono-add-end"
                    className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    End Date
                  </label>
                  <input
                    id="chrono-add-end"
                    type="text"
                    value={singleEnd}
                    onChange={(e) => setSingleEnd(e.target.value)}
                    placeholder="1896 (optional)"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="chrono-add-lat"
                    className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Latitude
                  </label>
                  <input
                    id="chrono-add-lat"
                    type="text"
                    value={singleLat}
                    onChange={(e) => setSingleLat(e.target.value)}
                    placeholder="51.5194"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="chrono-add-lng"
                    className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Longitude
                  </label>
                  <input
                    id="chrono-add-lng"
                    type="text"
                    value={singleLng}
                    onChange={(e) => setSingleLng(e.target.value)}
                    placeholder="-0.1269"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="chrono-add-wkt"
                  className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  WKT navPlace / Polygon Footprint (optional)
                </label>
                <input
                  id="chrono-add-wkt"
                  type="text"
                  value={singleWkt}
                  onChange={(e) => setSingleWkt(e.target.value)}
                  placeholder="POINT(-0.1269 51.5194) or POLYGON((...))"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="chrono-add-summary"
                  className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Summary (optional)
                </label>
                <textarea
                  id="chrono-add-summary"
                  rows={2}
                  value={singleSummary}
                  onChange={(e) => setSingleSummary(e.target.value)}
                  placeholder="Short description shown on the map popup and provenance drawer..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-indigo-500"
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  {ingestMode === 'append' ? 'Add Item to Timeline' : 'Start Timeline with Item'}
                </button>
              </div>
            </form>
          )}

          {tab === 'file' && (
            <label
              htmlFor="chrono-ingest-file-input"
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-10 text-center transition hover:border-indigo-500/70 hover:bg-slate-100 dark:hover:bg-slate-900 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500"
            >
              <FileUp className="h-8 w-8 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span className="mt-3 text-sm font-medium text-slate-900 dark:text-white">
                Click or press Enter to select a local heritage data file ({ingestMode === 'append' ? 'Append' : 'Replace'})
              </span>
              <span className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Accepts .json, .geojson, .jsonld (IIIF / Linked Art / Linked Places / Normalized), and .csv
              </span>
              <input
                id="chrono-ingest-file-input"
                type="file"
                accept=".json,.geojson,.jsonld,.csv,application/geo+json,text/csv,application/json"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          )}
        </div>
      </div>
    </div>
  );
};
