import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IngestionModal } from '../IngestionModal';
import type { ChronoPresetOption } from '../../types';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('IngestionModal', () => {
  it('hides the Presets tab in library mode when no presets are provided', () => {
    render(<IngestionModal open={true} onClose={vi.fn()} onDatasetLoaded={vi.fn()} />);

    expect(screen.queryByRole('tab', { name: /presets/i })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /paste set/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /fetch url/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /add item/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /upload/i })).toBeInTheDocument();
  });

  it('renders custom presets when provided and loads the clicked preset in replace mode', async () => {
    const user = userEvent.setup();
    const onDatasetLoaded = vi.fn();
    const onClose = vi.fn();

    const preset: ChronoPresetOption = {
      id: 'custom-1',
      badge: 'CUSTOM',
      title: 'Custom Museum Dossier',
      description: 'Test preset description',
      load: () => ({
        id: 'ds-custom',
        title: 'Custom Museum Dossier',
        subtitle: '1 item',
        format: 'json',
        items: [
          {
            id: 'c1',
            title: 'Artifact One',
            displayDate: '1900',
            start: Date.UTC(1900, 0, 1),
            media: { type: 'map', sourceUrl: 'urn:a1' },
          },
        ],
      }),
    };

    render(
      <IngestionModal
        open={true}
        onClose={onClose}
        onDatasetLoaded={onDatasetLoaded}
        presets={[preset]}
      />,
    );

    await user.click(screen.getByText('Custom Museum Dossier'));

    expect(onDatasetLoaded).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'ds-custom', title: 'Custom Museum Dossier' }),
      'replace',
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('supports pasting CSV in Append mode and shows validation error on invalid JSON', async () => {
    const user = userEvent.setup();
    const onDatasetLoaded = vi.fn();
    const onClose = vi.fn();

    render(<IngestionModal open={true} onClose={onClose} onDatasetLoaded={onDatasetLoaded} />);

    const textarea = screen.getByPlaceholderText(/paste iiif manifest/i);
    await user.clear(textarea);
    await user.type(textarea, '{{ broken: true');
    await user.click(screen.getByRole('button', { name: /replace timeline/i }));

    expect(screen.getByText(/invalid json syntax/i)).toBeInTheDocument();
    expect(onDatasetLoaded).not.toHaveBeenCalled();

    // Switch to Append and paste valid CSV
    await user.click(screen.getByRole('button', { name: /^append$/i }));
    await user.clear(textarea);
    await user.paste(
      'id,title,start,lat,lng,sourceUrl\nrow1,Bronze Axe,1885,51.5,-0.12,https://example.org/axe.glb',
    );
    await user.click(screen.getByRole('button', { name: /append to timeline/i }));

    expect(onDatasetLoaded).toHaveBeenCalledWith(
      expect.objectContaining({
        format: 'csv',
        items: [
          expect.objectContaining({
            id: 'row1',
            title: 'Bronze Axe',
            media: expect.objectContaining({ type: '3d' }),
          }),
        ],
      }),
      'append',
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('adds a single item via the Add Item form with WKT POINT and URL-inferred 3D media type', async () => {
    const user = userEvent.setup();
    const onDatasetLoaded = vi.fn();
    const onClose = vi.fn();

    render(<IngestionModal open={true} onClose={onClose} onDatasetLoaded={onDatasetLoaded} />);

    await user.click(screen.getByRole('tab', { name: /add item/i }));

    await user.type(screen.getByPlaceholderText(/bronze age axe/i), 'Egyptian Coffin Scan');
    await user.type(
      screen.getByPlaceholderText(/manifest\.json or https/i),
      'https://example.org/models/coffin.glb',
    );
    const startInput = screen.getByLabelText(/start date/i);
    await user.clear(startInput);
    await user.type(startInput, '950 BCE');
    await user.type(
      screen.getByPlaceholderText(/POINT\(-0\.1269 51\.5194\)/i),
      'POINT(31.2336 30.0478)',
    );

    await user.click(screen.getByRole('button', { name: /add item to timeline/i }));

    expect(onDatasetLoaded).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [
          expect.objectContaining({
            title: 'Egyptian Coffin Scan',
            location: expect.objectContaining({ lng: 31.2336, lat: 30.0478 }),
            media: expect.objectContaining({
              type: '3d',
              sourceUrl: 'https://example.org/models/coffin.glb',
            }),
          }),
        ],
      }),
      'append',
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('adds a remote video item with poster URL, remote VTT URL, and normalized inline VTT content', async () => {
    const user = userEvent.setup();
    const onDatasetLoaded = vi.fn();
    const onClose = vi.fn();

    render(<IngestionModal open={true} onClose={onClose} onDatasetLoaded={onDatasetLoaded} />);

    await user.click(screen.getByRole('tab', { name: /add item/i }));

    await user.type(screen.getByPlaceholderText(/bronze age axe/i), 'Sutton Hoo Field Film');
    // Pasting a remote .mp4 URL auto-reveals the Video/Audio & WebVTT fields
    await user.type(
      screen.getByPlaceholderText(/manifest\.json or https/i),
      'https://example.org/media/sutton-hoo-1939.mp4',
    );

    const mimeSelect = screen.getByLabelText(/media format \/ mime type/i);
    await user.selectOptions(mimeSelect, 'video/mp4');
    await user.type(
      screen.getByLabelText(/poster image url/i),
      'https://example.org/media/sutton-hoo-poster.jpg',
    );
    await user.type(
      screen.getByLabelText(/remote webvtt captions url/i),
      'https://example.org/media/sutton-hoo.vtt',
    );

    const vttTextarea = screen.getByLabelText(/inline webvtt content/i);
    await user.click(vttTextarea);
    await user.paste('00:00:01,000 --> 00:00:06,500\nExcavation of the ship burial.');

    await user.type(screen.getByPlaceholderText(/#xywh=/i), '#t=1,6.5');
    const startInput = screen.getByLabelText(/start date/i);
    await user.clear(startInput);
    await user.type(startInput, '1939');

    await user.click(screen.getByRole('button', { name: /add item to timeline/i }));

    expect(onDatasetLoaded).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [
          expect.objectContaining({
            title: 'Sutton Hoo Field Film',
            media: expect.objectContaining({
              type: 'av',
              sourceUrl: 'https://example.org/media/sutton-hoo-1939.mp4',
              targetId: '#t=1,6.5',
              mimeType: 'video/mp4',
              posterUrl: 'https://example.org/media/sutton-hoo-poster.jpg',
              vttUrl: 'https://example.org/media/sutton-hoo.vtt',
              vttContent:
                'WEBVTT\n\n00:00:01.000 --> 00:00:06.500\nExcavation of the ship burial.',
            }),
          }),
        ],
      }),
      'append',
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('requires a remote URL when Audio / Video (AV) is explicitly selected in Add Item', async () => {
    const user = userEvent.setup();
    const onDatasetLoaded = vi.fn();

    render(<IngestionModal open={true} onClose={vi.fn()} onDatasetLoaded={onDatasetLoaded} />);

    await user.click(screen.getByRole('tab', { name: /add item/i }));
    await user.type(screen.getByPlaceholderText(/bronze age axe/i), 'Missing Video URL');
    await user.selectOptions(screen.getByLabelText(/resource type/i), 'av');
    expect(screen.getByLabelText(/inline webvtt content/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add item to timeline/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/please enter a remote video or audio url/i);
    expect(onDatasetLoaded).not.toHaveBeenCalled();
  });

  it('adds a Linked Pasts / Linked Places item via structured fields in Add Item', async () => {
    const user = userEvent.setup();
    const onDatasetLoaded = vi.fn();
    const onClose = vi.fn();

    render(<IngestionModal open={true} onClose={onClose} onDatasetLoaded={onDatasetLoaded} />);

    await user.click(screen.getByRole('tab', { name: /add item/i }));
    await user.selectOptions(screen.getByLabelText(/resource type/i), 'linked-places');

    await user.type(screen.getByLabelText(/^title/i), 'Whitby Abbey');
    const startInput = screen.getByLabelText(/start date/i);
    await user.clear(startInput);
    await user.type(startInput, '>=657');
    await user.type(screen.getByLabelText(/latitude/i), '54.489');
    await user.type(screen.getByLabelText(/longitude/i), '-0.608');

    await user.type(screen.getByLabelText(/place type label/i), 'Monastery');
    await user.type(
      screen.getByLabelText(/place type uri/i),
      'http://vocab.getty.edu/aat/300443474',
    );
    await user.selectOptions(screen.getByLabelText(/location certainty/i), 'less-certain');
    await user.type(screen.getByLabelText(/alternate toponyms/i), 'Streoneshalh, Whitby');
    await user.type(
      screen.getByLabelText(/gazetteer \/ reference link uri/i),
      'https://en.wikipedia.org/wiki/Whitby_Abbey',
    );
    await user.selectOptions(screen.getByLabelText(/link relation/i), 'closeMatch');

    await user.click(screen.getByRole('button', { name: /add item to timeline/i }));

    expect(onDatasetLoaded).toHaveBeenCalledWith(
      expect.objectContaining({
        format: 'linked-places',
        items: [
          expect.objectContaining({
            title: 'Whitby Abbey',
            displayDate: '≥ 657',
            location: expect.objectContaining({ lat: 54.489, lng: -0.608 }),
            media: expect.objectContaining({
              type: 'map',
              sourceUrl: 'https://en.wikipedia.org/wiki/Whitby_Abbey',
            }),
            raw: expect.objectContaining({
              __sourceFormat: 'linked-places',
              names: [{ toponym: 'Streoneshalh' }, { toponym: 'Whitby' }],
              links: [
                {
                  identifier: 'https://en.wikipedia.org/wiki/Whitby_Abbey',
                  type: 'closeMatch',
                },
              ],
            }),
          }),
        ],
      }),
      'append',
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('adds a Linked Pasts item by pasting a raw Linked Places GeoJSON Feature in Add Item', async () => {
    const user = userEvent.setup();
    const onDatasetLoaded = vi.fn();
    const onClose = vi.fn();

    render(<IngestionModal open={true} onClose={onClose} onDatasetLoaded={onDatasetLoaded} />);

    await user.click(screen.getByRole('tab', { name: /add item/i }));
    await user.selectOptions(screen.getByLabelText(/resource type/i), 'linked-places');

    const lpTextarea = screen.getByLabelText(/or paste linked places geojson feature/i);
    await user.click(lpTextarea);
    await user.paste(
      JSON.stringify({
        type: 'Feature',
        '@id': 'https://w3id.org/locolligo/early-monasteries/25',
        properties: { title: 'Jarrow', when: '>=684', founder: 'Benedict Biscop' },
        geometry: { type: 'Point', coordinates: [-1.4722, 54.9804], certainty: 'certain' },
        links: [{ identifier: 'https://en.wikipedia.org/wiki/Monkwearmouth%E2%80%93Jarrow_Abbey', type: 'seeAlso' }],
      }),
    );

    await user.click(screen.getByRole('button', { name: /add item to timeline/i }));

    expect(onDatasetLoaded).toHaveBeenCalledWith(
      expect.objectContaining({
        format: 'linked-places',
        items: [
          expect.objectContaining({
            id: 'https://w3id.org/locolligo/early-monasteries/25',
            title: 'Jarrow',
            displayDate: '≥ 684',
            location: expect.objectContaining({ lng: -1.4722, lat: 54.9804 }),
            raw: expect.objectContaining({ __sourceFormat: 'linked-places' }),
          }),
        ],
      }),
      'append',
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('fetches remote URLs cleanly and displays HTTP fetch errors', async () => {
    const user = userEvent.setup();
    const onDatasetLoaded = vi.fn();

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500, statusText: 'Server Error', text: async () => '' })
      .mockResolvedValueOnce({
        ok: true,
        text: async () =>
          JSON.stringify([
            {
              id: 'u1',
              title: 'Remote Item',
              start: '1910',
              media: { type: 'map', sourceUrl: 'urn:u1' },
            },
          ]),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(<IngestionModal open={true} onClose={vi.fn()} onDatasetLoaded={onDatasetLoaded} />);

    await user.click(screen.getByRole('tab', { name: /fetch url/i }));
    const urlInput = screen.getByPlaceholderText(/example\.org\/iiif\/manifest/i);
    await user.type(urlInput, 'https://example.org/dataset.json');
    await user.click(screen.getByRole('button', { name: /fetch & replace/i }));

    await waitFor(() => {
      expect(screen.getByText(/500 Server Error/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /fetch & replace/i }));
    await waitFor(() => {
      expect(onDatasetLoaded).toHaveBeenCalledWith(
        expect.objectContaining({
          items: [expect.objectContaining({ id: 'u1', title: 'Remote Item' })],
        }),
        'replace',
      );
    });
  });
});
