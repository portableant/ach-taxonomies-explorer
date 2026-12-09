import type { ChronoDataset } from '../types';
import { parseLinkedPlaces } from '../adapters/linkedPlaces';
import earlyMonasteriesGeoJson from './early-monasteries-linkedplaces.geojson?raw';

export const EARLY_MONASTERIES_LINKED_PLACES_DATASET: ChronoDataset = parseLinkedPlaces(
  JSON.parse(earlyMonasteriesGeoJson),
  'https://w3id.org/locolligo/early-monasteries',
  'Early Monasteries (Linked Places GeoJSON)',
);
