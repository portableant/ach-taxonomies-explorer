// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  CHRONO_ACCENT_PRESETS,
  isChronoAccentPreset,
  resolveChronoThemeStyles,
} from '../theme';

describe('ChronoManifest theme & accent token resolution', () => {
  it('returns empty cssVars and default indigo accent hex when no customization is passed', () => {
    const resolved = resolveChronoThemeStyles();
    expect(resolved.accentName).toBe('indigo');
    expect(resolved.accentHex).toBe(CHRONO_ACCENT_PRESETS.indigo[500]);
    expect(resolved.cssVars).toEqual({});
  });

  it('resolves named accent presets to full --color-indigo-* and --chrono-accent-* ramps', () => {
    expect(isChronoAccentPreset('emerald')).toBe(true);
    expect(isChronoAccentPreset('#8b1e3f')).toBe(false);

    const resolved = resolveChronoThemeStyles('emerald');
    expect(resolved.accentName).toBe('emerald');
    expect(resolved.accentHex).toBe(CHRONO_ACCENT_PRESETS.emerald[500]);
    expect(resolved.cssVars['--color-indigo-600']).toBe(CHRONO_ACCENT_PRESETS.emerald[600]);
    expect(resolved.cssVars['--chrono-accent']).toBe(CHRONO_ACCENT_PRESETS.emerald[500]);
    expect(resolved.cssVars['--chrono-accent-strong']).toBe(CHRONO_ACCENT_PRESETS.emerald[600]);
    expect(resolved.cssVars['--chrono-accent-soft']).toBe(CHRONO_ACCENT_PRESETS.emerald[400]);
  });

  it('derives a complete hex shade ramp from arbitrary 3-digit or 6-digit hex colors', () => {
    const resolved = resolveChronoThemeStyles('#8b1e3f');
    expect(resolved.accentName).toBe('custom');
    expect(resolved.cssVars['--color-indigo-600']).toBe('#8b1e3f');
    expect(resolved.cssVars['--color-indigo-50']).toMatch(/^#[0-9a-f]{6}$/i);
    expect(resolved.cssVars['--color-indigo-950']).toMatch(/^#[0-9a-f]{6}$/i);
    expect(resolved.accentHex).toMatch(/^#[0-9a-f]{6}$/i);

    const shortHex = resolveChronoThemeStyles('#09f');
    expect(shortHex.cssVars['--color-indigo-600']).toBe('#0099ff');
  });

  it('supports non-hex CSS colors using color-mix and applies font/surface/panel/radius/cssVars tokens', () => {
    const resolved = resolveChronoThemeStyles('oklch(62% 0.19 25)', {
      accentStrong: '#991b1b',
      accentSoft: '#fca5a5',
      fontSans: '"Inter", sans-serif',
      fontMono: '"JetBrains Mono", monospace',
      surfaceBg: '#faf8f5',
      panelBg: '#f2eee7',
      borderColor: '#d6cfc2',
      radius: '0.25rem',
      cssVars: {
        '--custom-brand': '#123456',
        'ignored-non-var': 'bad',
      },
    });

    expect(resolved.cssVars['--color-indigo-50']).toContain('color-mix(');
    expect(resolved.cssVars['--chrono-accent-strong']).toBe('#991b1b');
    expect(resolved.cssVars['--chrono-accent-soft']).toBe('#fca5a5');
    expect(resolved.cssVars['--font-sans']).toBe('"Inter", sans-serif');
    expect(resolved.cssVars['--font-mono']).toBe('"JetBrains Mono", monospace');
    expect(resolved.cssVars['--chrono-surface']).toBe('#faf8f5');
    expect(resolved.cssVars['--chrono-panel']).toBe('#f2eee7');
    expect(resolved.cssVars['--chrono-border']).toBe('#d6cfc2');
    expect(resolved.cssVars['--chrono-radius']).toBe('0.25rem');
    expect(resolved.cssVars['--custom-brand']).toBe('#123456');
    expect(resolved.cssVars['ignored-non-var']).toBeUndefined();
  });
});
