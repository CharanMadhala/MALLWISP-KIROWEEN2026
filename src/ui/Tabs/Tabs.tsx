import { useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

import styles from './Tabs.module.css';
import { nextTabIndex } from './useTabsKeyboard';
import type { TabKey } from './useTabsKeyboard';

interface TabItem {
  id: string;
  label: ReactNode;
  /** Accessible name when the label is more than text (icons, status). Defaults to the visible text. */
  ariaLabel?: string;
}

interface TabsProps {
  ariaLabel: string;
  items: TabItem[];
  selectedId: string;
  onChange: (id: string) => void;
  /** Returns the id of the tabpanel a tab controls. Adds aria-controls to the tab. */
  panelIdFor?: (id: string) => string;
  /** Tab ids are `${idPrefix}-tab-${item.id}`, so a panel can use aria-labelledby. Defaults to a generated id. */
  idPrefix?: string;
}

const KEYS: readonly string[] = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];

export function Tabs({ ariaLabel, items, selectedId, onChange, panelIdFor, idPrefix }: TabsProps) {
  const generated = useId();
  const prefix = idPrefix ?? generated;
  const listRef = useRef<HTMLDivElement>(null);
  const selectedIndex = items.findIndex((item) => item.id === selectedId);
  // With no valid selection the first tab stays reachable.
  const tabbableIndex = selectedIndex === -1 ? 0 : selectedIndex;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!KEYS.includes(event.key) || items.length === 0) return;
    event.preventDefault();
    const nextIndex = nextTabIndex(items.length, tabbableIndex, event.key as TabKey);
    const next = items[nextIndex];
    if (next === undefined) return;
    onChange(next.id);
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[nextIndex]?.focus();
  }

  return (
    <div
      ref={listRef}
      className={styles.tabs}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
    >
      {items.map((item, index) => (
        <button
          key={item.id}
          id={`${prefix}-tab-${item.id}`}
          className={styles.tab}
          type="button"
          role="tab"
          aria-selected={item.id === selectedId}
          aria-label={item.ariaLabel}
          aria-controls={panelIdFor?.(item.id)}
          tabIndex={index === tabbableIndex ? 0 : -1}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
