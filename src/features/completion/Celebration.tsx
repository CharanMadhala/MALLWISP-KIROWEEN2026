import styles from './Celebration.module.css';

const SPARKLES = [
  { id: 'a', tone: 'accent' },
  { id: 'b', tone: 'primary' },
  { id: 'c', tone: 'cream' },
  { id: 'd', tone: 'accent' },
  { id: 'e', tone: 'primary' },
  { id: 'f', tone: 'cream' },
  { id: 'g', tone: 'accent' },
  { id: 'h', tone: 'primary' },
] as const;

/**
 * Sparkle shapes around whatever it is placed in (a positioned parent). Inline SVG stars, not new art; decorative and
 * pointer-transparent. Plays once with staggered delays; under reduced motion the sparkles simply sit there. Lazy-loaded.
 */
export default function Celebration({ size = 'lg' }: { size?: 'sm' | 'lg' }) {
  return (
    <span className={`${styles.sparkles} ${size === 'sm' ? styles.sm : styles.lg}`} data-testid="celebration" aria-hidden="true">
      {SPARKLES.map((sparkle) => (
        <svg key={sparkle.id} className={`${styles.star} ${styles[`at${sparkle.id}`] ?? ''} ${styles[sparkle.tone] ?? ''}`} viewBox="0 0 24 24" focusable="false">
          <path d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z" />
        </svg>
      ))}
    </span>
  );
}
