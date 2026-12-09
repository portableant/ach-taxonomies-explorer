import { expect, test, type Page } from '@playwright/test';

/**
 * Intercepts external third-party tile/media requests so E2E tests remain fast,
 * deterministic, and completely offline-safe without stalling on remote CDNs.
 */
async function stubExternalNetwork(page: Page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, async (route) => {
    const url = route.request().url();
    if (url.includes('openfreemap.org/styles/')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          version: 8,
          name: 'Stub Style',
          sources: {},
          layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#0f172a' } }],
        }),
      });
      return;
    }
    await route.fulfill({ status: 204, body: '' });
  });
}

test.describe('ChronoManifest E2E — Deep Links, Theming, Responsive Layout & Ingestion', () => {
  test.beforeEach(async ({ page }) => {
    await stubExternalNetwork(page);
  });

  test('loads deep-linked Historic England preset with light theme & emerald accent and live-syncs navigation/theme to URL', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/?preset=historic-england&theme=light&accent=emerald&tour=0');

    const root = page.locator('.chrono-manifest-root');
    await expect(root).toBeVisible();
    await expect(root).toHaveAttribute('data-chrono-theme', 'light');
    await expect(root).toHaveAttribute('data-chrono-accent', 'emerald');
    await expect(page.getByText('19 records')).toBeVisible();

    // Verify emerald accent CSS variable is applied on the workspace root
    const accentStrong = await root.evaluate((el) =>
      getComputedStyle(el).getPropertyValue('--color-indigo-600').trim(),
    );
    expect(accentStrong).toBe('#059669');

    // Verify desktop split-screen layout: mobile switcher is hidden (single Tailwind @layer utilities intact)
    await expect(page.locator('[data-tour="mobile-switcher"]')).toBeHidden();
    await expect(page.locator('[data-tour="stage-pane"]')).toBeVisible();
    await expect(page.locator('[data-tour="map-pane"]')).toBeVisible();

    // Advance to next timeline record and confirm URL updates ?item= live
    await page.getByRole('button', { name: 'Next record' }).click();
    await expect.poll(() => new URL(page.url()).searchParams.get('item')).toBeTruthy();

    // Toggle theme to dark and verify URL updates ?theme=dark and persists on reload
    await page.locator('[data-tour="theme-button"]').click();
    await expect(root).toHaveAttribute('data-chrono-theme', 'dark');
    await expect.poll(() => new URL(page.url()).searchParams.get('theme')).toBe('dark');

    await page.reload();
    await expect(page.locator('.chrono-manifest-root')).toHaveAttribute('data-chrono-theme', 'dark');
  });

  test('respects read-only ?ingest=0 deep link on British Museum preset and opens/closes Provenance drawer via Escape', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/?preset=british-museum&item=bm-03-rosetta-stone-iiif&ingest=0&tour=0');

    await expect(page.getByText('14 records')).toBeVisible();
    await expect(page.locator('[data-tour="ingest-button"]')).toHaveCount(0);

    // Open Provenance drawer and confirm active Rosetta Stone record metadata is shown
    const drawerToggle = page.locator('[data-tour="provenance-button"]');
    await drawerToggle.click();
    const drawer = page.locator('#chrono-provenance-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText('Rosetta Stone');

    // WAI-ARIA contract: first Escape dismisses any open tooltip on the focused close button; next Escape closes drawer
    if ((await page.getByRole('tooltip').count()) > 0) {
      await page.keyboard.press('Escape');
      await expect(page.getByRole('tooltip')).toHaveCount(0);
    }
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  });

  test('switches between Media Stage and Spatial Map cleanly on mobile viewports', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?preset=historic-england&tour=0');

    const mobileSwitcher = page.locator('[data-tour="mobile-switcher"]');
    await expect(mobileSwitcher).toBeVisible();
    await expect(page.locator('#chrono-stage-panel')).toBeVisible();
    await expect(page.locator('#chrono-map-panel')).toBeHidden();

    // Switch to Spatial Map tab
    await page.locator('#chrono-mobile-tab-map').click();
    await expect(page.locator('#chrono-map-panel')).toBeVisible();
    await expect(page.locator('#chrono-stage-panel')).toBeHidden();

    const mapBox = await page.locator('#chrono-map-panel').boundingBox();
    expect(mapBox?.width).toBeGreaterThan(350);
    expect(mapBox?.height).toBeGreaterThan(250);
  });

  test('appends a remote video + WebVTT record via the Ingestion Modal Add Item form', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/?preset=historic-england&tour=0');
    await expect(page.getByText('19 records')).toBeVisible();

    await page.locator('[data-tour="ingest-button"]').click();
    const modal = page.getByRole('dialog', { name: /ingest cultural heritage dataset/i });
    await expect(modal).toBeVisible();

    // Switch to Add Item tab & Append mode
    await modal.getByRole('tab', { name: 'Add Item' }).click();
    await modal.getByRole('button', { name: 'Append' }).click();

    await modal.getByLabel(/Title/i).fill('E2E Archival Film');
    await modal.getByLabel(/Start Date/i).fill('2025-05-01');
    await modal.getByLabel(/Resource Type/i).selectOption('av');
    await modal.getByLabel(/Resource URL/i).fill('https://media.example.org/archival-film.mp4');
    await modal.getByLabel(/Inline WebVTT/i).fill('00:00:00.000 --> 00:00:04.000\nArchival survey opening.');

    await modal.getByRole('button', { name: /Add Item to Timeline/i }).click();

    await expect(modal).toBeHidden();
    await expect(page.getByText('20 records', { exact: true })).toBeVisible();
    await expect(page.getByText('Archival survey opening.')).toBeVisible();
  });

  test('loads dense Peripleo Linked Places GeoJSON preset (72 monasteries) with temporal clustering & virtualization', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/?preset=early-monasteries&tour=0');

    await expect(page.getByText('72 records', { exact: true })).toBeVisible();
    await expect(page.getByText('Linked Places · GeoJSON')).toBeVisible();
    await expect(page.getByTestId('chrono-cluster-summary')).toBeVisible();

    // Virtualized + clustered timeline mounts far fewer than 72 DOM card buttons
    const renderedCardCount = await page.locator('.chrono-timeline-scroll button').count();
    expect(renderedCardCount).toBeGreaterThan(0);
    expect(renderedCardCount).toBeLessThan(30);

    // Stepping Next still navigates cleanly through individual places
    await page.getByRole('button', { name: 'Next record' }).click();
    await expect(page.getByText('Linked Gazetteer & Reference URIs')).toBeVisible();
  });
});
