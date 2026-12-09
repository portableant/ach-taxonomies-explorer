import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ChronoManifest } from './App';
import bundledCss from 'virtual:chrono-manifest-css';
import type {
  AppTheme,
  ChronoAccent,
  ChronoDataset,
  ChronoManifestProps,
  ChronoThemeTokens,
  InitialDataInput,
  MediaType,
  SelectSource,
  TimelineItem,
} from './types';

const STRING_ATTR_MAP: Record<string, keyof ChronoManifestProps> = {
  'initial-url': 'initialUrl',
  'format-hint': 'formatHint',
  title: 'title',
  subtitle: 'subtitle',
  'initial-item-id': 'initialItemId',
  'initial-filter': 'initialFilter',
  'initial-theme': 'initialTheme',
  theme: 'theme',
  accent: 'accent',
  'custom-css': 'customCss',
};

const BOOLEAN_ATTR_MAP: Record<string, keyof ChronoManifestProps> = {
  'full-viewport': 'fullViewport',
  'sync-document-theme': 'syncDocumentTheme',
  'show-ingest': 'showIngest',
  'disable-ingest': 'disableIngest',
  'show-export': 'showExport',
  'show-theme-toggle': 'showThemeToggle',
  'initial-drawer-open': 'initialDrawerOpen',
};

const TOKEN_ATTR_MAP: Record<string, keyof Omit<ChronoThemeTokens, 'cssVars'>> = {
  'accent-strong': 'accentStrong',
  'accent-soft': 'accentSoft',
  'font-sans': 'fontSans',
  'font-mono': 'fontMono',
  'surface-bg': 'surfaceBg',
  'panel-bg': 'panelBg',
  'border-color': 'borderColor',
  radius: 'radius',
};

const LOGO_ATTRS = ['logo-src', 'logo-alt', 'logo-href', 'logo-width', 'logo-height'] as const;
const JSON_ATTRS = ['initial-data', 'theme-tokens'] as const;

export const CHRONO_OBSERVED_ATTRIBUTES: readonly string[] = [
  ...Object.keys(STRING_ATTR_MAP),
  ...Object.keys(BOOLEAN_ATTR_MAP),
  ...Object.keys(TOKEN_ATTR_MAP),
  ...LOGO_ATTRS,
  ...JSON_ATTRS,
];

function parseBooleanAttribute(el: HTMLElement, name: string): boolean | undefined {
  if (!el.hasAttribute(name)) return undefined;
  const raw = el.getAttribute(name);
  if (raw === null) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === '' || normalized === 'true' || normalized === '1' || normalized === name) {
    return true;
  }
  if (normalized === 'false' || normalized === '0') {
    return false;
  }
  return undefined;
}

/**
 * Extracts `@property` at-rules from compiled Tailwind v4 CSS and registers them
 * once in `document.head` so Tailwind v4 gradients, borders, rings, and shadows
 * initialize properly inside Shadow DOM (since CSS `@property` is document-scoped).
 */
export function ensureDocumentTwProperties(cssText: string): void {
  if (typeof document === 'undefined' || !cssText) return;
  if (document.head.querySelector('style[data-chrono-tw-properties]')) return;

  const propertyRules = cssText.match(/@property\s+--[a-zA-Z0-9_-]+\s*\{[^}]*\}/g);
  if (!propertyRules || propertyRules.length === 0) return;

  const styleEl = document.createElement('style');
  styleEl.setAttribute('data-chrono-tw-properties', '');
  styleEl.textContent = propertyRules.join('\n');
  document.head.appendChild(styleEl);
}

/**
 * Converts HTML attributes on `<chrono-manifest>` into typed `ChronoManifestProps`.
 */
export function attributesToChronoProps(el: HTMLElement): Partial<ChronoManifestProps> {
  const props: Partial<ChronoManifestProps> = {
    // Embedded custom elements default to filling their own CSS host box
    fullViewport: false,
    syncDocumentTheme: false,
  };

  for (const [attr, propKey] of Object.entries(STRING_ATTR_MAP)) {
    if (el.hasAttribute(attr)) {
      const value = el.getAttribute(attr);
      if (value !== null) {
        if (attr === 'theme' || attr === 'initial-theme') {
          if (value === 'dark' || value === 'light') {
            (props as Record<string, unknown>)[propKey] = value;
          }
        } else if (attr === 'initial-filter') {
          if (['all', 'iiif', '3d', 'av', 'map', 'linked-art'].includes(value)) {
            props.initialFilter = value as MediaType | 'all';
          }
        } else {
          (props as Record<string, unknown>)[propKey] = value;
        }
      }
    }
  }

  for (const [attr, propKey] of Object.entries(BOOLEAN_ATTR_MAP)) {
    const parsed = parseBooleanAttribute(el, attr);
    if (parsed !== undefined) {
      (props as Record<string, unknown>)[propKey] = parsed;
    }
  }

  if (el.hasAttribute('logo-src')) {
    const src = el.getAttribute('logo-src') || '';
    if (src) {
      const widthAttr = Number(el.getAttribute('logo-width'));
      const heightAttr = Number(el.getAttribute('logo-height'));
      props.logo = {
        src,
        ...(el.hasAttribute('logo-alt') ? { alt: el.getAttribute('logo-alt') || undefined } : {}),
        ...(el.hasAttribute('logo-href') ? { href: el.getAttribute('logo-href') || undefined } : {}),
        ...(Number.isFinite(widthAttr) && widthAttr > 0 ? { width: widthAttr } : {}),
        ...(Number.isFinite(heightAttr) && heightAttr > 0 ? { height: heightAttr } : {}),
      };
    }
  }

  if (el.hasAttribute('initial-data')) {
    const rawData = el.getAttribute('initial-data');
    if (rawData !== null && rawData.trim()) {
      try {
        props.initialData = JSON.parse(rawData) as InitialDataInput;
      } catch {
        // Allow raw CSV or non-JSON string payloads
        props.initialData = rawData;
      }
    }
  }

  let parsedTokens: ChronoThemeTokens | undefined;
  if (el.hasAttribute('theme-tokens')) {
    const rawTokens = el.getAttribute('theme-tokens');
    if (rawTokens) {
      try {
        const obj = JSON.parse(rawTokens);
        if (obj && typeof obj === 'object') {
          parsedTokens = { ...(obj as ChronoThemeTokens) };
        }
      } catch {
        // Ignore malformed JSON in theme-tokens attribute
      }
    }
  }

  for (const [attr, tokenKey] of Object.entries(TOKEN_ATTR_MAP)) {
    if (el.hasAttribute(attr)) {
      const val = el.getAttribute(attr);
      if (val !== null && val.trim()) {
        parsedTokens = { ...(parsedTokens ?? {}), [tokenKey]: val.trim() };
      }
    }
  }

  if (parsedTokens) {
    props.themeTokens = parsedTokens;
  }

  return props;
}

const BaseHTMLElement =
  typeof HTMLElement !== 'undefined'
    ? HTMLElement
    : (class {} as unknown as typeof HTMLElement);

const HOST_SHADOW_CSS = `
:host {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 540px;
  contain: layout style;
}
`;

export class ChronoManifestElement extends BaseHTMLElement {
  static get observedAttributes(): string[] {
    return [...CHRONO_OBSERVED_ATTRIBUTES];
  }

  private viewerProps: Partial<ChronoManifestProps> = {};
  private customCssText = '';
  private readonly shadow: ShadowRoot;
  private readonly baseStyleEl: HTMLStyleElement;
  private readonly customStyleEl: HTMLStyleElement;
  private readonly mountEl: HTMLDivElement;
  private reactRoot: Root | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });

    ensureDocumentTwProperties(bundledCss);

    this.baseStyleEl = document.createElement('style');
    this.baseStyleEl.setAttribute('data-chrono-base-css', '');
    this.baseStyleEl.textContent = `${bundledCss}\n${HOST_SHADOW_CSS}`;

    this.customStyleEl = document.createElement('style');
    this.customStyleEl.setAttribute('data-chrono-host-css', '');

    this.mountEl = document.createElement('div');
    this.mountEl.setAttribute('part', 'container');
    this.mountEl.style.cssText = 'width:100%;height:100%;';

    this.shadow.append(this.baseStyleEl, this.customStyleEl, this.mountEl);
  }

  connectedCallback(): void {
    if (!this.reactRoot) {
      this.reactRoot = createRoot(this.mountEl);
    }
    this.renderViewer();
  }

  disconnectedCallback(): void {
    const root = this.reactRoot;
    this.reactRoot = null;
    if (root) {
      // Defer unmount to a microtask so React 19 never warns when an ancestor
      // React tree unmounts <chrono-manifest> synchronously during commit.
      queueMicrotask(() => {
        if (!this.isConnected) {
          root.unmount();
        }
      });
    }
  }

  attributeChangedCallback(): void {
    if (this.isConnected) {
      this.renderViewer();
    }
  }

  set props(value: Partial<ChronoManifestProps>) {
    this.viewerProps = value && typeof value === 'object' ? { ...value } : {};
    if (this.isConnected) {
      this.renderViewer();
    }
  }

  get props(): Partial<ChronoManifestProps> {
    return { ...this.viewerProps };
  }

  set styles(value: string) {
    this.customCssText = String(value || '');
    this.customStyleEl.textContent = this.customCssText;
  }

  get styles(): string {
    return this.customCssText;
  }

  set initialData(value: InitialDataInput | undefined) {
    this.viewerProps = { ...this.viewerProps, initialData: value };
    if (this.isConnected) {
      this.renderViewer();
    }
  }

  get initialData(): InitialDataInput | undefined {
    return this.viewerProps.initialData;
  }

  set theme(value: AppTheme | undefined) {
    this.viewerProps = { ...this.viewerProps, theme: value };
    if (this.isConnected) {
      this.renderViewer();
    }
  }

  get theme(): AppTheme | undefined {
    return this.viewerProps.theme;
  }

  set accent(value: ChronoAccent | undefined) {
    this.viewerProps = { ...this.viewerProps, accent: value };
    if (this.isConnected) {
      this.renderViewer();
    }
  }

  get accent(): ChronoAccent | undefined {
    return this.viewerProps.accent;
  }

  private renderViewer(): void {
    if (!this.reactRoot) return;

    const attrProps = attributesToChronoProps(this);
    const mergedThemeTokens =
      attrProps.themeTokens || this.viewerProps.themeTokens
        ? { ...(attrProps.themeTokens ?? {}), ...(this.viewerProps.themeTokens ?? {}) }
        : undefined;

    const mergedProps: ChronoManifestProps = {
      ...attrProps,
      ...this.viewerProps,
      ...(mergedThemeTokens ? { themeTokens: mergedThemeTokens } : {}),
      onSelectItem: (item: TimelineItem, source: SelectSource) => {
        this.dispatchEvent(
          new CustomEvent('chrono-select', {
            detail: { item, source },
            bubbles: true,
            composed: true,
          }),
        );
        this.viewerProps.onSelectItem?.(item, source);
      },
      onDatasetChange: (dataset: ChronoDataset) => {
        this.dispatchEvent(
          new CustomEvent('chrono-dataset-change', {
            detail: dataset,
            bubbles: true,
            composed: true,
          }),
        );
        this.viewerProps.onDatasetChange?.(dataset);
      },
      onThemeChange: (nextTheme: AppTheme) => {
        this.dispatchEvent(
          new CustomEvent('chrono-theme-change', {
            detail: nextTheme,
            bubbles: true,
            composed: true,
          }),
        );
        this.viewerProps.onThemeChange?.(nextTheme);
      },
      onError: (err: Error) => {
        this.dispatchEvent(
          new CustomEvent('chrono-error', {
            detail: err,
            bubbles: true,
            composed: true,
          }),
        );
        this.viewerProps.onError?.(err);
      },
    };

    this.reactRoot.render(
      React.createElement(ChronoManifest as React.ComponentType<ChronoManifestProps>, mergedProps),
    );
  }
}

export function defineChronoManifest(tagName = 'chrono-manifest'): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, ChronoManifestElement);
  }
}

defineChronoManifest();
