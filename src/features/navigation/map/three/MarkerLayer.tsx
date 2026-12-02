import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';

import type { FloorGeometry } from '../geometry';
import { labelReadable, labelScope, screenHeightPx, truncateLabel } from '../labels';
import { MAP_COLOURS, categoryColour } from '../map-colours';
import type { MapData, MapMarker } from '../types';
import { LabelSprite } from './LabelSprite';
import { bixPlaceholderTexture, facilityTexture, pinTexture, storeLabelTexture } from './textures';
import type { ViewState } from './camera-state';

interface MarkerLayerProps {
  geometry: FloorGeometry;
  y: number;
  stores: MapData['stores'];
  selectedStoreIds: ReadonlySet<string>;
  hasRoute: boolean;
  markers: readonly MapMarker[];
  hiddenFacilityKinds: readonly string[];
  view: ViewState;
  fontsReady: boolean;
}

const STORE_LABEL_H = 3.4;
const FOV_DEG = 40;

/** Store labels, facility markers and the Bix, stop and start markers of the active floor. */
export function MarkerLayer({ geometry: g, y, stores, selectedStoreIds, hasRoute, markers, hiddenFacilityKinds, view, fontsReady }: MarkerLayerProps) {
  const selectedRef = useRef<Group>(null);
  const othersRef = useRef<Group>(null);
  const facilitiesRef = useRef<Group>(null);
  const size = useThree((s) => s.size);

  // Hides labels that would be unreadable at the current zoom. Runs before each rendered frame.
  useFrame(() => {
    const scope = labelScope(view.distance, view.fitDistance);
    const readable = labelReadable(screenHeightPx(STORE_LABEL_H, view.distance, FOV_DEG, size.height));
    if (selectedRef.current !== null) selectedRef.current.visible = scope !== 'none';
    if (othersRef.current !== null) othersRef.current.visible = scope === 'all' && readable;
    if (facilitiesRef.current !== null) facilitiesRef.current.visible = scope === 'all' && readable;
  });

  const labelled = useMemo(
    () =>
      g.units.flatMap((u) => {
        const info = stores[u.id];
        if (info === undefined) return [];
        const selected = selectedStoreIds.has(u.id);
        const muted = hasRoute && !selected;
        const fill = selected ? MAP_COLOURS.selected : muted ? '#FFFFFF' : (categoryColour(info.group) ?? '#FFFFFF');
        return [{ id: u.id, selected, text: truncateLabel(info.name), fill, x: u.rect.x + u.rect.w / 2, z: u.rect.y + u.rect.h / 2 }];
      }),
    [g, stores, selectedStoreIds, hasRoute],
  );
  const floorMarkers = markers.filter((m) => m.floor === g.floor);

  if (!fontsReady) return null;
  return (
    <group>
      <group ref={othersRef}>
        {labelled
          .filter((l) => !l.selected)
          .map((l) => (
            <LabelSprite key={l.id} texture={storeLabelTexture(l.text, l.fill, false)} position={[l.x, y + 3.4, l.z]} height={STORE_LABEL_H} anchorBottom />
          ))}
      </group>
      <group ref={selectedRef}>
        {labelled
          .filter((l) => l.selected)
          .map((l) => (
            <LabelSprite key={l.id} texture={storeLabelTexture(l.text, l.fill, true)} position={[l.x, y + 3.4, l.z]} height={STORE_LABEL_H * 1.25} anchorBottom renderOrder={22} />
          ))}
      </group>
      <group ref={facilitiesRef}>
        {g.facilities.filter((f) => !hiddenFacilityKinds.includes(f.kind)).map((f) => (
          <LabelSprite key={f.id} texture={facilityTexture(f.kind)} position={[f.at.x, y + 1.2, f.at.y]} height={5.2} anchorBottom />
        ))}
      </group>
      {floorMarkers.map((m) =>
        m.kind === 'bix' ? (
          <LabelSprite key={m.id} texture={bixPlaceholderTexture()} position={[m.x, y + 1.5, m.y]} height={7} anchorBottom renderOrder={30} />
        ) : (
          <LabelSprite
            key={m.id}
            texture={pinTexture(m.label ?? (m.kind === 'start' ? 'Start' : 'Stop'), m.kind)}
            position={[m.x, y + 1.5, m.y]}
            height={3.6}
            anchorBottom
            renderOrder={28}
          />
        ),
      )}
    </group>
  );
}
