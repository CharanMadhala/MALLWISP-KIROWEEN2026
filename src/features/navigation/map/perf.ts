// Perf hooks the dev page uses to measure the map. Not used in product code.
export interface RenderInfoSample {
  calls: number;
  triangles: number;
  frame: number;
}

export interface PerfSink {
  firstFrame: (ms: number) => void;
  renderInfo: (sample: RenderInfoSample) => void;
  /** Median frame time of the warm-up probe, in ms. */
  probe?: (medianMs: number) => void;
}
