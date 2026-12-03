import { useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PerspectiveCamera } from 'three';

import { CAMERA_EASE_MS, easedPose, tweenProgress } from '../camera-ease';
import { ELEVATION_DEG, cameraPosition, clampPose, defaultDistance, fitDistance, nearlyEqual } from './camera-state';
import type { CameraPose, ViewState } from './camera-state';

export type CameraCommand = { id: number; type: 'zoom-in' | 'zoom-out' | 'rotate-left' | 'rotate-right' };

interface CameraRigProps {
  extent: { widthM: number; depthM: number };
  floorY: number;
  resetToken: number;
  reducedMotion: boolean;
  command?: CameraCommand | undefined;
  /** A plan point (x east, y south, metres) to ease to when its token changes. */
  focus?: { token: number; x: number; y: number } | undefined;
  view: ViewState;
}

/** How close the camera comes when it eases to a focus point, as a share of the default distance. */
const FOCUS_DISTANCE = 0.6;

const FOV_DEG = 40;
const ELEVATION_RAD = (ELEVATION_DEG * Math.PI) / 180;
const ZOOM_STEP = 1.3;
const ROTATE_STEP = Math.PI / 16;

interface Limits {
  extent: { widthM: number; depthM: number };
  maxDistance: number;
  reducedMotion: boolean;
  fit: number;
}

interface Controller {
  goal: CameraPose;
  current: CameraPose | null;
  /** Set for programmatic moves (floor change, reset, zoom buttons): a timed ease from `from` to the goal. Pointer input clears it. */
  tween: { from: CameraPose; start: number } | null;
  limits: Limits;
  invalidate: () => void;
}

function syncController(c: Controller, limits: Limits, invalidate: () => void): void {
  c.limits = limits;
  c.invalidate = invalidate;
}

function setGoal(c: Controller, next: CameraPose, eased = false): void {
  c.goal = clampPose(next, c.limits.extent, c.limits.maxDistance);
  c.tween = eased && c.current !== null && !c.limits.reducedMotion ? { from: c.current, start: performance.now() } : null;
  c.invalidate();
}

/** Pointer input: one pointer pans, right button or shift rotates, two pointers pinch to zoom and twist to rotate, wheel zooms. */
function attachPointerControls(dom: HTMLCanvasElement, c: Controller): () => void {
  const pointers = new Map<number, { x: number; y: number }>();
  let lastPinch: { dist: number; angle: number } | null = null;
  dom.style.touchAction = 'none';

  const pinch = () => {
    const [a, b] = [...pointers.values()];
    if (a === undefined || b === undefined) return null;
    return { dist: Math.hypot(b.x - a.x, b.y - a.y), angle: Math.atan2(b.y - a.y, b.x - a.x) };
  };
  const onDown = (e: PointerEvent) => {
    try {
      dom.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointers (the dev page pan test) cannot be captured.
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastPinch = pointers.size === 2 ? pinch() : null;
  };
  const onMove = (e: PointerEvent) => {
    const prev = pointers.get(e.pointerId);
    if (prev === undefined) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = c.goal;
    if (pointers.size === 2) {
      const now = pinch();
      if (now !== null && lastPinch !== null && now.dist > 0 && lastPinch.dist > 0) {
        let dAngle = now.angle - lastPinch.angle;
        if (dAngle > Math.PI) dAngle -= 2 * Math.PI;
        if (dAngle < -Math.PI) dAngle += 2 * Math.PI;
        setGoal(c, { ...g, distance: g.distance * (lastPinch.dist / now.dist), yaw: g.yaw + dAngle });
      }
      lastPinch = now;
      return;
    }
    if (e.buttons === 2 || e.shiftKey) {
      setGoal(c, { ...g, yaw: g.yaw + dx * 0.005 });
      return;
    }
    // Ground metres per screen pixel at the target; vertical drag is foreshortened by sin(elevation).
    const perPx = (2 * g.distance * Math.tan((FOV_DEG * Math.PI) / 360)) / Math.max(1, dom.clientHeight);
    const up = perPx / Math.sin(ELEVATION_RAD);
    const right = { x: Math.cos(g.yaw), z: -Math.sin(g.yaw) };
    const forward = { x: -Math.sin(g.yaw), z: -Math.cos(g.yaw) };
    setGoal(c, { ...g, x: g.x - right.x * dx * perPx + forward.x * dy * up, z: g.z - right.z * dx * perPx + forward.z * dy * up });
  };
  const onUp = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    lastPinch = null;
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    setGoal(c, { ...c.goal, distance: c.goal.distance * Math.exp(e.deltaY * 0.0012) });
  };
  const onContext = (e: Event) => e.preventDefault();

  dom.addEventListener('pointerdown', onDown);
  dom.addEventListener('pointermove', onMove);
  dom.addEventListener('pointerup', onUp);
  dom.addEventListener('pointercancel', onUp);
  dom.addEventListener('wheel', onWheel, { passive: false });
  dom.addEventListener('contextmenu', onContext);
  return () => {
    dom.removeEventListener('pointerdown', onDown);
    dom.removeEventListener('pointermove', onMove);
    dom.removeEventListener('pointerup', onUp);
    dom.removeEventListener('pointercancel', onUp);
    dom.removeEventListener('wheel', onWheel);
    dom.removeEventListener('contextmenu', onContext);
  };
}

/** Moves the pose towards the goal (or snaps with reduced motion) and writes the camera. Returns true while still moving. */
function stepCamera(c: Controller, camera: PerspectiveCamera, view: ViewState, delta: number): boolean {
  const target = c.goal;
  let pose = c.current;
  if (c.tween !== null && pose !== null && !c.limits.reducedMotion) {
    const now = performance.now();
    pose = easedPose(c.tween.from, target, now, c.tween.start, CAMERA_EASE_MS);
    const finished = tweenProgress(now, c.tween.start, CAMERA_EASE_MS) >= 1;
    if (finished) c.tween = null;
    c.current = pose;
    const [tx, ty, tz] = cameraPosition(pose);
    camera.position.set(tx, ty, tz);
    camera.lookAt(pose.x, pose.floorY, pose.z);
    view.distance = pose.distance;
    view.fitDistance = c.limits.fit;
    return !finished;
  }
  if (pose === null || c.limits.reducedMotion || nearlyEqual(pose, target)) {
    pose = { ...target };
  } else {
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 12);
    pose = {
      x: pose.x + (target.x - pose.x) * k,
      z: pose.z + (target.z - pose.z) * k,
      floorY: pose.floorY + (target.floorY - pose.floorY) * k,
      yaw: pose.yaw + (target.yaw - pose.yaw) * k,
      distance: pose.distance + (target.distance - pose.distance) * k,
    };
  }
  c.current = pose;
  const [px, py, pz] = cameraPosition(pose);
  camera.position.set(px, py, pz);
  camera.lookAt(pose.x, pose.floorY, pose.z);
  view.distance = pose.distance;
  view.fitDistance = c.limits.fit;
  return !nearlyEqual(pose, target);
}

/** Three-quarter camera at 40 degrees with pan, zoom and rotate limits. No OrbitControls and no drei. */
export function CameraRig({ extent, floorY, resetToken, reducedMotion, command, focus, view }: CameraRigProps) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const dom = useThree((s) => s.gl.domElement);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const regress = useThree((s) => s.performance.regress);
  // Any camera movement lowers the render resolution until the camera has been still for the debounce time.
  const moved = useCallback(() => {
    regress();
    invalidate();
  }, [regress, invalidate]);

  const aspect = size.width / Math.max(1, size.height);
  const fit = fitDistance(aspect, FOV_DEG, extent);
  const limits: Limits = { extent, maxDistance: fit * 1.3, reducedMotion, fit };
  const home: CameraPose = { x: extent.widthM / 2, z: extent.depthM / 2, floorY, yaw: 0, distance: defaultDistance(fit, aspect) };

  const [c] = useState<Controller>(() => ({ goal: clampPose(home, limits.extent, limits.maxDistance), current: null, tween: null, limits, invalidate: moved }));

  useLayoutEffect(() => {
    syncController(c, { extent, maxDistance: fit * 1.3, reducedMotion, fit }, moved);
  });

  // Floor change: move the target height, keep the rest.
  useEffect(() => {
    setGoal(c, { ...c.goal, floorY }, true);
  }, [c, floorY]);

  // Reset control, and re-fit when the viewport changes shape.
  const aspectBucket = Math.round(aspect * 10);
  useEffect(() => {
    setGoal(c, { x: extent.widthM / 2, z: extent.depthM / 2, floorY, yaw: 0, distance: defaultDistance(fit, aspectBucket / 10) }, true);
    // `floorY` and `fit` are read on purpose without being triggers: a floor change keeps the camera, a resize re-fits through aspectBucket.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c, resetToken, aspectBucket, extent.widthM, extent.depthM]);

  const lastCommand = useRef(-1);
  useEffect(() => {
    if (command === undefined || command.id === lastCommand.current) return;
    lastCommand.current = command.id;
    const g = c.goal;
    if (command.type === 'zoom-in') setGoal(c, { ...g, distance: g.distance / ZOOM_STEP }, true);
    else if (command.type === 'zoom-out') setGoal(c, { ...g, distance: g.distance * ZOOM_STEP }, true);
    else if (command.type === 'rotate-left') setGoal(c, { ...g, yaw: g.yaw - ROTATE_STEP }, true);
    else setGoal(c, { ...g, yaw: g.yaw + ROTATE_STEP }, true);
  }, [c, command]);

  // Focus point (S11): an added stop. The floor is switched by the parent; this eases the target to the point.
  const lastFocus = useRef(-1);
  useEffect(() => {
    if (focus === undefined || focus.token === lastFocus.current) return;
    lastFocus.current = focus.token;
    setGoal(c, { ...c.goal, x: focus.x, z: focus.y, floorY, distance: defaultDistance(fit, aspect) * FOCUS_DISTANCE }, true);
    // floorY, fit and aspect are read at the moment of the focus on purpose; only a new token moves the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c, focus]);

  useEffect(() => attachPointerControls(dom, c), [dom, c]);

  useFrame((_, delta) => {
    if (stepCamera(c, camera, view, delta)) invalidate();
  });

  return null;
}
