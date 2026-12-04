// View model of the navigation panel. The controller builds it from the domain view; the view only renders it.
import type { FacilityOption } from '../../domain/navigation';
import type { FacilityArtKind } from '../../ui/FacilitySticker/facility-art';

export interface StepRow {
  index: number;
  text: string;
  floorShort: string;
  state: 'done' | 'current' | 'upcoming';
}

export interface ArrivedModel {
  stopName: string;
  floorName: string;
  storeId: string;
  /** `categoryGroup` of the store, for the sticker. */
  group: string | undefined;
  facility: boolean;
  /** S12: sticker art for a facility stop (washroom, seating, refreshments, restaurant). */
  art?: FacilityArtKind | undefined;
  /** True when the stop is the entrance chosen by "Guide me to an exit". */
  exit: boolean;
  /** True when no stop is left, so the next action is Finish. */
  last: boolean;
}

export interface PanelModel {
  floorLabel: string;
  nextStopLabel: string | undefined;
  instruction: string;
  distanceLabel: string | undefined;
  thenLabel: string | undefined;
  pose: 'pointing' | 'flying';
  stepIndex: number;
  /** The step ends at a floor change that must be confirmed. */
  floorChange: { toFloorName: string } | undefined;
  steps: StepRow[];
  stopsLeft: number;
  totalsLabel: string;
  arrived: ArrivedModel | undefined;
  finished: boolean;
}

export interface StopChoice {
  id: string;
  name: string;
  floorName: string;
  facility: boolean;
}

export interface FacilityFilter {
  id: string;
  label: string;
  kinds: readonly string[];
  /** S12: facility sticker art shown on the chip. */
  art?: FacilityArtKind;
}

/** Marker groups on the map. Entrances are always shown and are not filters. */
export const FACILITY_FILTERS: readonly FacilityFilter[] = [
  { id: 'lifts', label: 'Lifts', kinds: ['lift'] },
  { id: 'escalators', label: 'Escalators', kinds: ['escalator'] },
  { id: 'stairs', label: 'Stairs', kinds: ['stairs'] },
  { id: 'washrooms', label: 'Washrooms', kinds: ['toilets'], art: 'washroom' },
  { id: 'food', label: 'Food', kinds: ['food'], art: 'refreshments' },
  { id: 'seating', label: 'Seating', kinds: ['seating'], art: 'seating' },
  { id: 'fire', label: 'Fire exits (safety only)', kinds: ['fire-exit'] },
];

export const DEFAULT_SHOWN: readonly string[] = ['lifts', 'escalators', 'washrooms'];

export type { FacilityOption };
