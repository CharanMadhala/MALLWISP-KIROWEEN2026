import { lazy, Suspense } from 'react';
import { Loader } from '../../ui/Loader/Loader';
import { Sheet } from '../../ui/Sheet/Sheet';
import type { WizardResult } from './wizard-model';

// The wizard and the catalogue load only when the sheet opens, so the first page stays small.
const AddItemWizard = lazy(() => import('./AddItemWizard'));

interface AddItemSheetProps {
  open: boolean;
  onAdd: (result: WizardResult) => string | undefined;
  onClose: () => void;
}

/** S12: the step-by-step "add an item" pop-up, used on the Describe page and by "Add item" on the Review page. */
export function AddItemSheet({ open, onAdd, onClose }: AddItemSheetProps) {
  return (
    <Sheet open={open} label="Add an item" onClose={onClose}>
      {open ? (
        <Suspense fallback={<Loader label="Loading" />}>
          <AddItemWizard onAdd={onAdd} onClose={onClose} />
        </Suspense>
      ) : null}
    </Sheet>
  );
}
