import { BrandMark } from '../BrandMark/BrandMark';
import { Button } from '../Button/Button';
import { cx } from '../cx';
import { Icon } from '../Icon/Icon';
import { Check, RotateCcw } from '../icons';
import styles from './Header.module.css';
import { stepStateFor } from './journeyStepState';

const STEPS = ['Describe', 'Review', 'Discover', 'Start point', 'Route', 'Navigate', 'Done'] as const;

type StepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

interface HeaderProps {
  variant: 'light' | 'night';
  /** 0 shows the brand only. 1 to 7 is the current journey step. */
  step: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  brandHref?: string;
  /** Destination of a completed step. Return undefined for plain text. */
  stepHref?: (stepNumber: StepNumber) => string | undefined;
  /** Called when Start over is activated. The Header navigates and opens nothing itself. */
  onStartOver?: () => void;
}

export function Header({ variant, step, brandHref = '/', stepHref, onStartOver }: HeaderProps) {
  const currentName = step > 0 ? STEPS[step - 1] : undefined;

  return (
    <header className={cx(styles.hdr, variant === 'night' && styles.night)} data-variant={variant}>
      {/* No aria-label: the accessible name is the visible wordmark plus a hidden " home" (WCAG 2.5.3 label in name). */}
      <a className={styles.brandLink} href={brandHref}>
        <BrandMark />
        <span className={styles.srOnly}> home</span>
      </a>
      {step > 0 ? (
        <>
          <ol className={styles.progress} aria-label="Journey progress">
            {STEPS.map((name, index) => {
              const position = (index + 1) as StepNumber;
              const state = stepStateFor(step, position);
              if (state === 'current') {
                return (
                  <li key={name} className={styles.current}>
                    <span aria-current="step">{name}</span>
                  </li>
                );
              }
              if (state === 'upcoming') {
                return (
                  <li key={name}>
                    <span>{name}</span>
                  </li>
                );
              }
              const href = stepHref?.(position);
              return (
                <li key={name} className={styles.done}>
                  {href !== undefined ? (
                    <a href={href}>
                      <Icon icon={Check} className={styles.check} />
                      {name}
                    </a>
                  ) : (
                    <span>
                      <Icon icon={Check} className={styles.check} />
                      {name}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          <span className={styles.compact}>
            Step {step} of 7 · {currentName}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className={styles.startOver}
            aria-label="Start over"
            leadingIcon={<Icon icon={RotateCcw} />}
            onClick={onStartOver}
          >
            Start over
          </Button>
        </>
      ) : (
        <span className={styles.spacer} />
      )}
    </header>
  );
}
