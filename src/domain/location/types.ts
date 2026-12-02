// Pure location types. No React, DOM, server or network imports are allowed in src/domain.

export type Confidence = 'exact' | 'probable' | 'ambiguous' | 'none';

export interface Candidate {
  kind: 'landmark' | 'store';
  id: string;
  name: string;
  floor: string;
  description: string;
  nodeId: string;
  x: number;
  y: number;
}

export interface Resolution {
  confidence: Confidence;
  /** At most `MAX_SHORTLIST`, best first, ties broken by id. */
  candidates: Candidate[];
  question?: string;
  /** True only for a single `probable` fuzzy candidate, where the app may ask the AI to confirm it. */
  needsAi: boolean;
}

export interface LandmarkInput {
  id: string;
  type: string;
  name: string;
  floor: string;
  x: number;
  y: number;
  nodeId: string;
  routable: boolean;
  aliases: readonly string[];
  description: string;
}

export interface StoreInput {
  id: string;
  name: string;
  floor: string;
  description?: string;
}

/** Graph place for a store: where its entrance is. */
export interface PlaceInput {
  id: string;
  nodeId: string;
  x: number;
  y: number;
}

export interface FloorInput {
  id: string;
  name: string;
  shortName: string;
}

export interface LocationSource {
  landmarks: readonly LandmarkInput[];
  stores: readonly StoreInput[];
  places: readonly PlaceInput[];
  floors: readonly FloorInput[];
}

export interface SearchEntry {
  candidate: Candidate;
  /** Normalised names and aliases to compare against. */
  terms: readonly string[];
}

export interface LocationIndex {
  floors: readonly FloorInput[];
  /** Pillar candidates by id. Pillars are only reached through the pillar pattern. */
  pillars: ReadonlyMap<string, Candidate>;
  /** Every non-pillar start the shopper may name: routable landmarks and stores. */
  entries: readonly SearchEntry[];
  /** Every candidate that may be offered, by id. */
  byId: ReadonlyMap<string, Candidate>;
}

export interface AiLocationResult {
  candidates: readonly { id: string; confidence: Confidence }[];
  question?: string;
}
