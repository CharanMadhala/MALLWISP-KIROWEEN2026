import { Button } from '../../ui/Button/Button';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { Stack } from '../../ui/layout/Stack';

interface ScreenPlaceholderProps {
  title: string;
  continueLabel: string;
  onContinue: () => void;
}

/** A disposable stand-in for a screen. A feature sprint replaces each one. */
export function ScreenPlaceholder({ title, continueLabel, onContinue }: ScreenPlaceholderProps) {
  return (
    <Stack>
      <Eyebrow variant="chip">Placeholder</Eyebrow>
      <h1 className="h1" tabIndex={-1}>
        {title}
      </h1>
      <p className="lede">Placeholder screen. The real screen is built in a later sprint.</p>
      <div>
        <Button variant="primary" onClick={onContinue}>
          {continueLabel}
        </Button>
      </div>
    </Stack>
  );
}
