declare module '@micropasts/linked-art-viewer' {
  export type LinkedArtTheme = 'light' | 'dark';
  export type LinkedArtViewMode = 'graph' | 'tree' | 'raw' | 'triples';

  export interface LinkedArtViewerOptions {
    url?: string;
    data?: Record<string, any> | string | null;
    theme?: LinkedArtTheme;
    modal?: boolean;
    buttonText?: string;
    showUrlInput?: boolean;
    height?: string;
    fetchOptions?: RequestInit;
  }

  export class LinkedArtViewer {
    constructor(target: string | HTMLElement, options?: LinkedArtViewerOptions);
    loadUrl(url: string): Promise<void>;
    setData(json: Record<string, any> | string): void;
    setMode(mode: LinkedArtViewMode): Promise<void>;
    setTheme(theme: LinkedArtTheme): void;
    toggleTheme(): void;
    openModal(): void;
    closeModal(): void;
  }

  export default LinkedArtViewer;
}

declare module '@micropasts/linked-art-viewer/style.css';

declare module '@micropasts/provenance-timeline' {
  export type ProvenanceTheme = 'light' | 'dark';

  export interface ProvenanceTimelineOptions {
    url?: string;
    data?: Record<string, any> | string | null;
    theme?: ProvenanceTheme;
    showUrlInput?: boolean;
    showGaps?: boolean;
    fetchOptions?: RequestInit;
  }

  export class ProvenanceTimeline {
    constructor(target: string | HTMLElement, options?: ProvenanceTimelineOptions);
    loadUrl(url: string): Promise<void>;
    setData(json: Record<string, any> | string): void;
    setTheme(theme: ProvenanceTheme): void;
    toggleTheme(): void;
  }

  export default ProvenanceTimeline;
}

declare module '@micropasts/provenance-timeline/style.css';
