import type { StepRow } from './model';
import styles from './NavigationScreen.module.css';

/** Every remaining instruction with its floor. The accessible alternative to the map; works without WebGL. */
export function StepsList({ steps }: { steps: readonly StepRow[] }) {
  if (steps.length === 0) return <p className="body-sm">No steps left. Every stop is done.</p>;
  return (
    <ol className={styles.steps} aria-label="Steps">
      {steps.map((step) => (
        <li
          key={step.index}
          className={step.state === 'done' ? styles.done : step.state === 'current' ? styles.current : undefined}
          aria-current={step.state === 'current' ? 'step' : undefined}
          data-state={step.state}
        >
          <span>
            {step.text}
            {step.state === 'done' ? <span className={styles.srOnly}> (done)</span> : null}
          </span>
          <span className={styles.meta}>{step.floorShort}</span>
        </li>
      ))}
    </ol>
  );
}
