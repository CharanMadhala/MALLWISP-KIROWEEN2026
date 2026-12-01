// Lucide icon data for the facility markers, drawn onto canvas textures. Only the 2px-stroke Lucide glyphs are used.
import * as armchair from 'lucide-react/icons/armchair';
import * as arrowUpDown from 'lucide-react/icons/arrow-up-down';
import * as chevronsUp from 'lucide-react/icons/chevrons-up';
import * as doorOpen from 'lucide-react/icons/door-open';
import * as footprints from 'lucide-react/icons/footprints';
import * as logIn from 'lucide-react/icons/log-in';
import * as toilet from 'lucide-react/icons/toilet';
import * as utensils from 'lucide-react/icons/utensils';

import type { FacilityKind } from '../geometry';

export type IconNode = [string, Record<string, string | number>][];

function readNode(module: unknown): IconNode {
  const data = (module as { __iconData?: { node?: unknown } }).__iconData;
  if (data === undefined || !Array.isArray(data.node)) throw new Error('Unexpected lucide-react icon module shape.');
  return data.node as IconNode;
}

export const FACILITY_ICONS: Readonly<Record<FacilityKind, IconNode>> = {
  lift: readNode(arrowUpDown),
  escalator: readNode(chevronsUp),
  stairs: readNode(footprints),
  toilets: readNode(toilet),
  seating: readNode(armchair),
  food: readNode(utensils),
  entrance: readNode(logIn),
  'fire-exit': readNode(doorOpen),
};

export const FACILITY_LABELS: Readonly<Record<FacilityKind, string>> = {
  lift: 'Lift',
  escalator: 'Escalator',
  stairs: 'Stairs',
  toilets: 'Toilets',
  seating: 'Seating',
  food: 'Food',
  entrance: 'Entrance',
  'fire-exit': 'Fire exit',
};
