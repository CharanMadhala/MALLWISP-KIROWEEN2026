import { normalise } from './normalise';
import type { Candidate, LocationIndex, LocationSource, SearchEntry } from './types';

/** Landmark types that are never offered as a start: fire stairs and fire exits are safety information only. */
const EXCLUDED_TYPES = new Set(['FSTAIR', 'EXIT']);
const GENERIC_SUFFIX = /\s(?:store|shop|kiosk|outlet)$/;

function uniqueTerms(terms: readonly string[]): string[] {
  return [...new Set(terms.map(normalise).filter((term) => term.length >= 2))];
}

/** Built once from the landmark, store, place and floor data. */
export function buildLocationIndex(source: LocationSource): LocationIndex {
  const pillars = new Map<string, Candidate>();
  const byId = new Map<string, Candidate>();
  const entries: SearchEntry[] = [];

  for (const landmark of source.landmarks) {
    if (!landmark.routable || EXCLUDED_TYPES.has(landmark.type)) continue;
    const candidate: Candidate = {
      kind: 'landmark',
      id: landmark.id,
      name: landmark.name,
      floor: landmark.floor,
      description: landmark.description,
      nodeId: landmark.nodeId,
      x: landmark.x,
      y: landmark.y,
    };
    byId.set(candidate.id, candidate);
    if (landmark.type === 'P') pillars.set(candidate.id, candidate);
    else entries.push({ candidate, terms: uniqueTerms([landmark.name, ...landmark.aliases]) });
  }

  const places = new Map(source.places.map((place) => [place.id, place]));
  for (const store of source.stores) {
    const place = places.get(store.id);
    if (place === undefined) continue;
    const candidate: Candidate = {
      kind: 'store',
      id: store.id,
      name: store.name,
      floor: store.floor,
      description: store.description ?? `${store.name} entrance`,
      nodeId: place.nodeId,
      x: place.x,
      y: place.y,
    };
    byId.set(candidate.id, candidate);
    const name = normalise(store.name);
    entries.push({ candidate, terms: uniqueTerms([name, name.replace(GENERIC_SUFFIX, '')]) });
  }

  return { floors: source.floors, pillars, entries, byId };
}
