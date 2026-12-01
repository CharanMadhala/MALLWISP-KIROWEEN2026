import type { ConnectorType } from './types';

export interface ConnectorCost {
  /** Wait charged once per ride (a lift ride over several floors waits once). */
  waitS: number;
  /** Charged for each floor change. */
  perFloorS: number;
}

export interface RoutingConfig {
  walkingSpeedMps: number;
  connectors: Record<ConnectorType, ConnectorCost>;
  nonPreferredMultiplier: number;
  maxStops: number;
  checkpoint: {
    turnAngleDeg: number;
    junctionMinDegree: number;
    junctionAngleDeg: number;
    minSpacingM: number;
    landmarkRadiusM: number;
  };
  display: { distanceRoundM: number };
}

/** All values are proposed defaults, tuned later with a decision record (mall-data.md section 6A). */
export const ROUTING_CONFIG: RoutingConfig = {
  walkingSpeedMps: 1.2,
  connectors: {
    ESC: { waitS: 0, perFloorS: 35 },
    LIFT: { waitS: 60, perFloorS: 8 },
    STAIR: { waitS: 0, perFloorS: 25 },
  },
  nonPreferredMultiplier: 3,
  maxStops: 8,
  checkpoint: {
    turnAngleDeg: 30,
    junctionMinDegree: 3,
    junctionAngleDeg: 10,
    minSpacingM: 15,
    landmarkRadiusM: 10,
  },
  display: { distanceRoundM: 10 },
};
