import type { AppView, CascadeStageId } from '../types/taxonomy';

export interface DeepLinkState {
  view?: AppView;
  stage?: CascadeStageId | 'all';
  tab?: string;
  caseId?: string;
  node?: string;
  q?: string;
  rq?: string;
  fmt?: string;
  scope?: string;
}

const VALID_VIEWS = new Set<AppView>([
  'cascade',
  'explorer',
  'graph',
  'timeline',
  'lod',
  'pathway',
  'counterfactual',
  'evidence',
]);

const VALID_STAGES = new Set<CascadeStageId | 'all'>([
  'all',
  'stocks',
  'activities',
  'services',
  'benefits',
]);

export function parseHashState(): DeepLinkState {
  if (typeof window === 'undefined') return {};
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw) return {};

  const params = new URLSearchParams(raw);
  const state: DeepLinkState = {};

  const view = params.get('view') as AppView | null;
  if (view && VALID_VIEWS.has(view)) {
    state.view = view;
  }

  const stage = params.get('stage') as CascadeStageId | 'all' | null;
  if (stage && VALID_STAGES.has(stage)) {
    state.stage = stage;
  }

  const tab = params.get('tab');
  if (tab) state.tab = tab;

  const caseId = params.get('case');
  if (caseId) state.caseId = caseId;

  const node = params.get('node');
  if (node) state.node = node;

  const q = params.get('q');
  if (q) state.q = q;

  const rq = params.get('rq');
  if (rq) state.rq = rq;

  const fmt = params.get('fmt');
  if (fmt) state.fmt = fmt;

  const scope = params.get('scope');
  if (scope) state.scope = scope;

  return state;
}

export function writeHashParams(
  updates: Record<string, string | null | undefined>,
  mode: 'replace' | 'push' = 'replace'
) {
  if (typeof window === 'undefined') return;
  const raw = window.location.hash.replace(/^#\/?/, '');
  const params = new URLSearchParams(raw);

  for (const [key, val] of Object.entries(updates)) {
    if (val === null || val === undefined || val === '') {
      params.delete(key);
    } else {
      params.set(key, val);
    }
  }

  const nextHash = params.toString() ? `#${params.toString()}` : '';
  if (window.location.hash === nextHash) return;

  const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
  if (mode === 'push') {
    window.history.pushState(null, '', nextUrl);
  } else {
    window.history.replaceState(null, '', nextUrl);
  }
}

export function setViewHash(
  view: AppView,
  extra?: Record<string, string | null | undefined>
) {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams();
  params.set('view', view);
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v) params.set(k, v);
    }
  }
  const nextHash = `#${params.toString()}`;
  if (window.location.hash === nextHash) return;
  window.history.pushState(
    null,
    '',
    `${window.location.pathname}${window.location.search}${nextHash}`
  );
}
