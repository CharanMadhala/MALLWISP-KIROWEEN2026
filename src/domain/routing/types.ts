// Pure routing types. No React, DOM, file-system, network or AI imports are allowed in src/domain.

export type ConnectorType = 'LIFT' | 'ESC' | 'STAIR';
export type NodeKind = 'CORRIDOR' | 'ENTRANCE' | 'CONNECTOR' | 'FACILITY' | 'FIRE';
export type Preference = 'lift' | 'escalator' | 'stairs';
export type StepType = 'WALK' | ConnectorType;

export interface FloorData {
  id: string;
  name: string;
  /** LGF 0, UGF 1, FF 2, SF 3, TF 4. */
  order: number;
}

export interface NodeData {
  id: string;
  floor: string;
  /** Metres, x east. */
  x: number;
  /** Metres, y south. */
  y: number;
  kind: NodeKind;
}

/** Walking edge, usable in both directions. */
export interface EdgeData {
  id: string;
  from: string;
  to: string;
  lengthM: number;
  corridorId?: string;
}

/** Directed floor connector between adjacent floors. Costs come from the routing config. */
export interface ConnectorData {
  id: string;
  type: ConnectorType;
  from: string;
  to: string;
}

export interface PlaceData {
  id: string;
  name: string;
  kind: 'store' | 'facility';
  facilityType?: string;
  floor: string;
  x: number;
  y: number;
  nodeId: string;
}

/** Plain JSON graph shape shared with the S1 generator. */
export interface GraphData {
  floors: FloorData[];
  nodes: NodeData[];
  edges: EdgeData[];
  connectors: ConnectorData[];
  places: PlaceData[];
}

export type GraphErrorCode =
  | 'duplicate_id'
  | 'unknown_floor'
  | 'dangling_reference'
  | 'invalid_length'
  | 'invalid_connector_type'
  | 'connector_floor_gap'
  | 'fire_node_routable'
  | 'invalid_coordinate';

export interface GraphError {
  code: GraphErrorCode;
  /** ID of the offending record. */
  id: string;
  message: string;
}

/** One directed move out of a node. Walking edges produce one arc per direction. */
export interface Arc {
  /** Rank of the target node in `Graph.nodes`. */
  to: number;
  kind: StepType;
  /** Edge ID or connector ID. */
  id: string;
  /** Walking length in metres, 0 for connectors. */
  lengthM: number;
  /** Real walking time for WALK arcs (integer ms), 0 for connectors. */
  walkTimeMs: number;
  corridorId?: string;
}

export interface Graph {
  floors: ReadonlyMap<string, FloorData>;
  /** Sorted by ID, so the index is the rank. */
  nodes: readonly NodeData[];
  nodeIndex: ReadonlyMap<string, number>;
  /** Per node, sorted by neighbour rank then arc ID. */
  arcs: readonly (readonly Arc[])[];
  edges: ReadonlyMap<string, EdgeData>;
  places: ReadonlyMap<string, PlaceData>;
  /** Sorted by place ID. */
  placeList: readonly PlaceData[];
  /** Instances per facility type, sorted by place ID. */
  placesByFacilityType: ReadonlyMap<string, readonly PlaceData[]>;
}

export type BuildGraphResult = { ok: true; graph: Graph } | { ok: false; errors: GraphError[] };

export interface RouteRequest {
  startNodeId: string;
  /** Place IDs. */
  stopIds: readonly string[];
  preference: Preference;
  forbid?: readonly ConnectorType[];
  order: 'optimise' | 'manual';
  allowPartial?: boolean;
  /** Extra stops allowed beyond `maxStops`, for facility stops added during navigation (they are not store stops). */
  extraStops?: number;
}

export interface PathStep {
  from: string;
  to: string;
  type: StepType;
  /** Edge ID for WALK, connector ID otherwise. */
  id: string;
  lengthM: number;
  /** Real time in ms. */
  timeMs: number;
  /** Time in ms with the preference multiplier applied. */
  costMs: number;
}

export type CheckpointKind = 'turn' | 'junction' | 'connector_entry' | 'connector_exit' | 'destination';

export interface Checkpoint {
  index: number;
  /** Position of the checkpoint node in the leg's node sequence (0 is the leg start). */
  nodeIndex: number;
  nodeId: string;
  floorId: string;
  kind: CheckpointKind;
  distanceFromPreviousM: number;
  confirmFloorChange?: boolean;
}

export interface Instruction {
  index: number;
  kind: 'walk' | 'turn' | 'connector' | 'arrival';
  text: string;
  /** Rounded walking distance, for walk instructions. */
  distanceM?: number;
  /** Index of the checkpoint where this instruction is carried out or confirmed. */
  endsAtCheckpoint: number;
}

export interface Leg {
  stopId: string;
  fromNodeId: string;
  toNodeId: string;
  steps: PathStep[];
  costMs: number;
  timeMs: number;
  distanceM: number;
  checkpoints: Checkpoint[];
  instructions: Instruction[];
}

export interface ConnectorUse {
  type: ConnectorType;
  fromFloorId: string;
  toFloorId: string;
  legIndex: number;
}

export interface SkippedStop {
  stopId: string;
  nodeId: string;
}

export interface Route {
  startNodeId: string;
  /** Planned stops in visiting order, without skipped stops. */
  stopIds: string[];
  legs: Leg[];
  skippedStops: SkippedStop[];
  connectorsUsed: ConnectorUse[];
  totalCostMs: number;
  totalTimeMs: number;
  totalDistanceM: number;
  displayedDistanceM: number;
  displayedMinutes: number;
}

export type PlanError =
  | { code: 'unknown_start'; nodeId: string }
  | { code: 'unknown_stop'; stopId: string }
  | { code: 'too_many_stops'; count: number; max: number }
  | { code: 'unreachable'; stopIds: string[]; nodeIds: string[] }
  | { code: 'no_feasible_order' }
  | { code: 'no_facility'; facilityType: string };

export type PlanResult = { ok: true; route: Route } | { ok: false; error: PlanError };

export interface FacilityInsertion {
  route: Route;
  facilityId: string;
  /** 0 inserts before the first stop, stops.length appends after the last. */
  position: number;
  addedCostMs: number;
}

export type InsertFacilityResult = ({ ok: true } & FacilityInsertion) | { ok: false; error: PlanError };
