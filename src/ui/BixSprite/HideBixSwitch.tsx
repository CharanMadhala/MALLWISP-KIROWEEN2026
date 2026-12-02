import { useSyncExternalStore } from 'react';

import { Switch } from '../Switch/Switch';
import { bixPreferenceStore } from './bix-preference';

/** The "Hide Bix" setting (decision 0026). Lives in the footer and in the navigation More actions sheet. */
export function HideBixSwitch() {
  const read = () => bixPreferenceStore.getState().hidden;
  const hidden = useSyncExternalStore(bixPreferenceStore.subscribe, read, read);
  return (
    <Switch
      label="Hide Bix"
      checked={hidden}
      onChange={(event) => {
        bixPreferenceStore.getState().setHidden(event.target.checked);
      }}
    />
  );
}
