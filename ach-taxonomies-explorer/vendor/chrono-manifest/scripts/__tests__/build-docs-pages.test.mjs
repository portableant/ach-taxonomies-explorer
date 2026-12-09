// @vitest-environment node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  parseReadmeToPages,
  renderMarkdownToHtml,
  syncDocsFromReadme,
} from '../build-docs-pages.mjs';

const tempDirs = [];

function makeTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chrono-docs-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('README-to-Docs Multi-Page Generator', () => {
  it('splits README sections cleanly while ignoring # comments inside fenced code blocks', () => {
    const sample = [
      '# My Viewer',
      '',
      'Intro paragraph.',
      '',
      '## Features',
      '- Feature A',
      '',
      '## Quick Start',
      '```bash',
      '# Not a heading',
      '## Also not a heading',
      'npm install',
      '```',
      '',
      '## Props API',
      '| Prop | Type |',
      '| :--- | :--- |',
      "| `theme` | `'dark' \\| 'light'` |",
    ].join('\n');

    const { projectTitle, pages } = parseReadmeToPages(sample);
    expect(projectTitle).toBe('My Viewer');
    expect(pages.map((p) => p.fileName)).toEqual([
      'index.html',
      'quick-start.html',
      'props-api.html',
    ]);
  });

  it('renders GFM tables with escaped pipes, code blocks with Copy buttons, and heading anchors', () => {
    const md = [
      '### Options',
      '',
      '| Name | Value |',
      '| :--- | :--- |',
      '| `mode` | `a \\| b` |',
      '',
      '```ts',
      'const x = 1 < 2;',
      '```',
    ].join('\n');

    const { html, headings } = renderMarkdownToHtml(md);
    expect(headings).toEqual([{ level: 3, id: 'options', text: 'Options' }]);
    expect(html).toContain('<th scope="col">Name</th>');
    expect(html).toContain('<code>a | b</code>');
    expect(html).toContain('data-copy-code');
    expect(html).toContain('const x = 1 &lt; 2;');
  });

  it('syncs pages whenever README.md changes and prunes deleted sections automatically', () => {
    const tmp = makeTempDir();
    const readmePath = path.join(tmp, 'README.md');
    const outDir = path.join(tmp, 'docs', 'guide');

    fs.writeFileSync(
      readmePath,
      '# Demo\n\nHello.\n\n## Features\n- Fast\n\n## Old Section\nOld body.\n',
      'utf8',
    );

    const first = syncDocsFromReadme({ rootDir: tmp, readmePath, outDir });
    expect(first.pageCount).toBe(2);
    expect(fs.existsSync(path.join(outDir, 'index.html'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, 'old-section.html'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, 'docs.css'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, 'docs.js'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, 'search-index.json'))).toBe(true);

    // Update README: replace "Old Section" with "New Guide"
    fs.writeFileSync(
      readmePath,
      '# Demo\n\nUpdated intro.\n\n## Features\n- Faster\n\n## New Guide\nFresh body.\n',
      'utf8',
    );

    const second = syncDocsFromReadme({ rootDir: tmp, readmePath, outDir });
    expect(second.pageCount).toBe(2);
    expect(fs.existsSync(path.join(outDir, 'old-section.html'))).toBe(false);
    expect(fs.existsSync(path.join(outDir, 'new-guide.html'))).toBe(true);
    expect(fs.readFileSync(path.join(outDir, 'index.html'), 'utf8')).toContain('Updated intro.');
    expect(fs.readFileSync(path.join(outDir, 'new-guide.html'), 'utf8')).toContain('Fresh body.');
  });

  it('generates all sections cleanly from the repository README.md', () => {
    const tmp = makeTempDir();
    const outDir = path.join(tmp, 'guide');
    const result = syncDocsFromReadme({
      readmePath: path.resolve(process.cwd(), 'README.md'),
      outDir,
    });

    expect(result.pageCount).toBeGreaterThanOrEqual(9);
    expect(fs.existsSync(path.join(outDir, 'index.html'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, 'architecture.html'))).toBe(true);
    const indexHtml = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
    expect(indexHtml).toContain('Launch Live Demo');
    expect(indexHtml).toContain('../index.html');
    expect(indexHtml).toContain('../images/chrono-manifest-demo.png');
    const archHtml = fs.readFileSync(path.join(outDir, 'architecture.html'), 'utf8');
    expect(archHtml).toContain('class="mermaid"');
    expect(archHtml).toContain('mermaid.esm.min.mjs');
    const searchIndex = JSON.parse(fs.readFileSync(path.join(outDir, 'search-index.json'), 'utf8'));
    expect(searchIndex.length).toBeGreaterThan(15);

    // Repo-relative source links (e.g. ./src/events.ts) should point to GitHub rather than 404ing in docs/guide/
    const eventsHtml = fs.readFileSync(path.join(outDir, 'bidirectional-event-bus.html'), 'utf8');
    expect(eventsHtml).toContain(
      'https://github.com/MicroPasts/chrono-manifest/blob/main/src/events.ts',
    );
    expect(eventsHtml).not.toContain('href="./src/events.ts"');

    // Demo deep links to the GitHub Pages homepage should localize to ../index.html?... inside docs/guide/
    const presetsHtml = fs.readFileSync(path.join(outDir, 'built-in-sample-presets.html'), 'utf8');
    expect(presetsHtml).toContain('href="../index.html?preset=historic-england"');
    expect(presetsHtml).toContain('href="../index.html?preset=british-museum"');
  });
});
