import { useId } from 'react';

import { cx } from '../cx';
import styles from './RadioGroup.module.css';

interface RadioOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface RadioGroupProps {
  legend: string;
  name?: string;
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  layout?: 'column' | 'row';
}

export function RadioGroup({ legend, name, options, value, onChange, layout = 'column' }: RadioGroupProps) {
  const generated = useId();
  const groupName = name ?? generated;
  return (
    <fieldset className={cx(styles.group, layout === 'row' && styles.row)}>
      <legend className={styles.legend}>{legend}</legend>
      {options.map((option) => (
        <label className={styles.radio} key={option.value}>
          <input
            className={styles.input}
            type="radio"
            name={groupName}
            value={option.value}
            checked={value === option.value}
            disabled={option.disabled}
            onChange={() => onChange(option.value)}
          />
          <span className={styles.disc} aria-hidden="true" />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
