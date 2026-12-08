import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Download,
  Search,
  X,
  ChevronsUpDown,
  ChevronsDownUp,
} from 'lucide-react';
import { taxonomyData } from '../data/taxonomy';

interface JsonTreeNodeProps {
  nodeKey: string | null;
  value: unknown;
  path: string;
  depth: number;
  defaultOpenDepth: number;
  forceVersion: number;
  searchQuery: string;
  onCopyPath: (path: string) => void;
  copiedPath: string | null;
}

function matchesSearch(value: unknown, key: string | null, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  if (key && key.toLowerCase().includes(q)) return true;
  if (value === null || value === undefined) return 'null'.includes(q);
  if (typeof value === 'string') return value.toLowerCase().includes(q);
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value).toLowerCase().includes(q);
  }
  if (Array.isArray(value)) {
    return value.some((item) => matchesSearch(item, null, q));
  }
  if (typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).some(([k, v]) =>
      matchesSearch(v, k, q)
    );
  }
  return false;
}

function JsonTreeNode({
  nodeKey,
  value,
  path,
  depth,
  defaultOpenDepth,
  forceVersion,
  searchQuery,
  onCopyPath,
  copiedPath,
}: JsonTreeNodeProps) {
  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === 'object' && !isArray;
  const isBranch = isArray || isObject;

  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const [lastForceVersion, setLastForceVersion] = useState(forceVersion);

  if (lastForceVersion !== forceVersion) {
    setLastForceVersion(forceVersion);
    setManualOpen(null);
  }

  const isOpen =
    manualOpen !== null
      ? manualOpen
      : searchQuery.trim() !== ''
      ? true
      : depth < defaultOpenDepth;

  if (!matchesSearch(value, nodeKey, searchQuery)) {
    return null;
  }

  const entries: [string, unknown][] = isArray
    ? (value as unknown[]).map((v, i) => [String(i), v])
    : isObject
    ? Object.entries(value as Record<string, unknown>)
    : [];

  const renderPrimitive = (val: unknown) => {
    if (val === null) {
      return <span className="font-mono text-slate-400">null</span>;
    }
    if (typeof val === 'boolean') {
      return <span className="font-mono font-semibold text-violet-700">{String(val)}</span>;
    }
    if (typeof val === 'number') {
      return <span className="font-mono font-semibold text-teal-700">{val}</span>;
    }
    const str = String(val);
    const isHighlighted =
      searchQuery.trim() !== '' &&
      str.toLowerCase().includes(searchQuery.trim().toLowerCase());
    return (
      <span
        className={`font-mono break-words text-emerald-800 ${
          isHighlighted ? 'rounded bg-amber-200/80 px-0.5 text-slate-950' : ''
        }`}
      >
        &ldquo;{str}&rdquo;
      </span>
    );
  };

  const isKeyHighlighted =
    nodeKey !== null &&
    searchQuery.trim() !== '' &&
    nodeKey.toLowerCase().includes(searchQuery.trim().toLowerCase());

  return (
    <div className={depth > 0 ? 'ml-4 border-l border-stone-200 pl-3' : ''}>
      <div className="group flex items-start gap-1.5 rounded py-0.5 text-xs hover:bg-stone-100/80">
        {isBranch ? (
          <button
            type="button"
            onClick={() => setManualOpen(!isOpen)}
            aria-expanded={isOpen}
            aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${nodeKey ?? 'root'}`}
            className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-stone-200 hover:text-slate-900"
          >
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        ) : (
          <span className="mt-0.5 inline-block h-4 w-4 shrink-0" aria-hidden="true" />
        )}

        <div className="min-w-0 flex-1 leading-relaxed">
          {nodeKey !== null && (
            <>
              <span
                className={`font-mono font-semibold text-slate-800 ${
                  isKeyHighlighted ? 'rounded bg-amber-200/80 px-0.5' : ''
                }`}
              >
                {nodeKey}
              </span>
              <span className="mx-1 font-mono text-slate-400">:</span>
            </>
          )}

          {isBranch ? (
            <button
              type="button"
              onClick={() => setManualOpen(!isOpen)}
              className="font-mono text-slate-500 hover:text-slate-900"
            >
              {isArray ? `[${entries.length}]` : `{${entries.length} keys}`}
            </button>
          ) : (
            renderPrimitive(value)
          )}
        </div>

        <button
          type="button"
          onClick={() => onCopyPath(path)}
          title={`Copy JSONPath: ${path}`}
          className="mr-1 hidden shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-slate-500 hover:bg-stone-200 hover:text-slate-900 group-hover:inline-flex"
        >
          {copiedPath === path ? (
            <>
              <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              Path
            </>
          )}
        </button>
      </div>

      {isBranch && isOpen && (
        <div>
          {entries.map(([k, v]) => {
            const childPath = isArray ? `${path}[${k}]` : `${path}.${k}`;
            return (
              <JsonTreeNode
                key={childPath}
                nodeKey={k}
                value={v}
                path={childPath}
                depth={depth + 1}
                defaultOpenDepth={defaultOpenDepth}
                forceVersion={forceVersion}
                searchQuery={searchQuery}
                onCopyPath={onCopyPath}
                copiedPath={copiedPath}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export function JsonTreeViewer() {
  const [searchQuery, setSearchQuery] = useState('');
  const [defaultOpenDepth, setDefaultOpenDepth] = useState(2);
  const [forceVersion, setForceVersion] = useState(0);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const rawJson = useMemo(() => JSON.stringify(taxonomyData, null, 2), []);

  const handleCopyPath = async (path: string) => {
    try {
      await navigator.clipboard.writeText(path);
      setCopiedPath(path);
      window.setTimeout(() => setCopiedPath(null), 1600);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([rawJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ach-taxonomy-v${taxonomyData.metadata.schemaVersion}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const expandAll = () => {
    setDefaultOpenDepth(10);
    setForceVersion((v) => v + 1);
  };

  const collapseAll = () => {
    setDefaultOpenDepth(1);
    setForceVersion((v) => v + 1);
  };

  return (
    <section
      aria-labelledby="json-tree-heading"
      className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Canonical Dataset Inspector · Schema v{taxonomyData.metadata.schemaVersion}
          </p>
          <h2
            id="json-tree-heading"
            className="mt-1 text-2xl font-semibold tracking-tight text-slate-900"
          >
            Interactive JSON Tree View
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Browse, search, and copy JSONPath expressions across the full canonical{' '}
            <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">achTaxonomy.json</code>{' '}
            dataset. Hover any row to copy its JSONPath.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50"
          >
            <ChevronsUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50"
          >
            <ChevronsDownUp className="h-3.5 w-3.5" aria-hidden="true" />
            Collapse
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download .json
          </button>
        </div>
      </div>

      {/* Flex-aligned Search Bar */}
      <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-stone-300 bg-stone-50/70 px-3.5 py-2 transition focus-within:border-slate-900 focus-within:bg-white focus-within:ring-2 focus-within:ring-slate-900/10">
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <label htmlFor="json-tree-search" className="sr-only">
          Filter JSON keys or values
        </label>
        <input
          id="json-tree-search"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setSearchQuery('');
          }}
          placeholder="Filter JSON keys or values (e.g. WEMWBS, 91.30, Avebury, Liverpool)..."
          className="w-full flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear JSON filter"
            className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-stone-200 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-4 max-h-[560px] overflow-auto rounded-xl border border-stone-200 bg-stone-50/40 p-4">
        <JsonTreeNode
          nodeKey="achTaxonomy"
          value={taxonomyData}
          path="$"
          depth={0}
          defaultOpenDepth={defaultOpenDepth}
          forceVersion={forceVersion}
          searchQuery={searchQuery}
          onCopyPath={handleCopyPath}
          copiedPath={copiedPath}
        />
      </div>
    </section>
  );
}
