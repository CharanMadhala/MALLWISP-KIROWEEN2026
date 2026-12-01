import { Icon } from '../../../ui/Icon/Icon';
import { Notice } from '../../../ui/Notice/Notice';
import { Info } from './map-icons';

export const FALLBACK_TEXT = 'The 3D map is unavailable on this device. Use the steps list.';

/** Shown instead of the 3D map when WebGL2 is missing, the context is lost or the frame-time probe fails. The SVG renderer is not built yet. */
export function FallbackNotice() {
  return (
    <Notice variant="info" icon={<Icon icon={Info} />} title="Map unavailable">
      {FALLBACK_TEXT}
    </Notice>
  );
}
