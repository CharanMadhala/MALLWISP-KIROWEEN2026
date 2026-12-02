// Test helper: the real location index built from the bundled data (no map, no network).
import { buildLocationIndex } from '../../domain/location';
import floorsFile from '../../../data/mall/hollow-moon/floors.json';
import graphFile from '../../../data/mall/hollow-moon/graph.json';
import landmarksFile from '../../../data/mall/hollow-moon/landmarks.json';
import storesFile from '../../../data/mall/hollow-moon/stores.json';

export const testFloors = floorsFile.floors;
export const testIndex = buildLocationIndex({
  landmarks: landmarksFile.landmarks,
  stores: storesFile.stores,
  places: graphFile.places,
  floors: testFloors,
});
