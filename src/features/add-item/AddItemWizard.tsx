import { useEffect, useMemo, useRef, useState } from 'react';
import type { CatalogueProduct } from '../../domain/discovery';
import { Badge } from '../../ui/Badge/Badge';
import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Checkbox } from '../../ui/Checkbox/Checkbox';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowLeft, ArrowRight, Check, Plus, RefreshCw, TriangleAlert } from '../../ui/icons';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { loadCatalogue } from '../discover/catalogue';
import { brandsFor, categoryName, matchCount, priceBands, toResult, wizardGroups } from './wizard-model';
import type { WizardResult } from './wizard-model';
import styles from './AddItemWizard.module.css';

type Step = 'group' | 'category' | 'brand' | 'price' | 'added';

export interface AddItemWizardProps {
  /** Adds the item. Returns an error message when it could not be added (for example, the list is full). */
  onAdd: (result: WizardResult) => string | undefined;
  onClose: () => void;
}

const STEPS: readonly Step[] = ['group', 'category', 'brand', 'price'];

/**
 * S12: add one item in four small steps (what, which kind, brands, price), using only what the demo catalogue sells.
 * Shown inside a Sheet: a bottom sheet on phones and a centred panel on laptops.
 */
export default function AddItemWizard({ onAdd, onClose }: AddItemWizardProps) {
  const [products, setProducts] = useState<readonly CatalogueProduct[] | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [step, setStep] = useState<Step>('group');
  const [groupId, setGroupId] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [brands, setBrands] = useState<string[]>([]);
  const [error, setError] = useState<string | undefined>(undefined);
  const [lastAdded, setLastAdded] = useState<string | undefined>(undefined);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let current = true;
    loadCatalogue().then(
      (catalogue) => {
        if (current) setProducts(catalogue.products);
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  // Each new step moves focus to its question, so keyboard and screen reader users follow along.
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const groups = useMemo(() => (products === undefined ? [] : wizardGroups(products)), [products]);
  const group = groups.find((g) => g.id === groupId);

  function restart() {
    setStep('group');
    setGroupId(undefined);
    setCategory(undefined);
    setBrands([]);
    setError(undefined);
  }

  function back() {
    setError(undefined);
    if (step === 'category') setStep('group');
    else if (step === 'brand') setStep(group !== undefined && group.categories.length > 1 ? 'category' : 'group');
    else if (step === 'price') setStep('brand');
  }

  function pickGroup(id: string) {
    setGroupId(id);
    const only = groups.find((g) => g.id === id)?.categories;
    // A group with one kind of product goes straight to brands.
    if (only?.length === 1 && only[0] !== undefined) {
      setCategory(only[0].id);
      setBrands([]);
      setStep('brand');
    } else {
      setStep('category');
    }
  }

  function finish(maxRupees: number | undefined) {
    if (category === undefined) return;
    const result = toResult(category, brands, maxRupees);
    const problem = onAdd(result);
    if (problem !== undefined) {
      setError(problem);
      return;
    }
    setLastAdded(result.name);
    setStep('added');
  }

  const position = STEPS.indexOf(step);
  const progress = position === -1 ? null : (
    <p className={styles.progress} aria-label={`Step ${String(position + 1)} of ${String(STEPS.length)}`}>
      {STEPS.map((s, i) => (
        <span key={s} className={i <= position ? styles.on : undefined} />
      ))}
    </p>
  );

  if (failed) {
    return (
      <div className={styles.wizard}>
        <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="The demo catalogue did not load">
          Your list is safe. Try again.
        </Notice>
        <div className={styles.row}>
          <Button
            variant="primary"
            leadingIcon={<Icon icon={RefreshCw} />}
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    );
  }

  if (products === undefined) {
    return (
      <div className={styles.wizard} aria-live="polite">
        <Loader label="Loading the demo catalogue" />
        <span>Bix is opening the catalogue…</span>
      </div>
    );
  }

  return (
    <div className={styles.wizard}>
      {progress}

      {step === 'group' ? (
        <>
          <h2 className="title" tabIndex={-1} ref={headingRef}>
            What are you looking for?
          </h2>
          <div className={styles.grid}>
            {groups.map((g) => (
              <button key={g.id} type="button" className={styles.option} onClick={() => { pickGroup(g.id); }}>
                <b>{g.label}</b>
                <span>{g.categories.map((c) => c.label).join(', ')}</span>
              </button>
            ))}
          </div>
        </>
      ) : null}

      {step === 'category' && group !== undefined ? (
        <>
          <h2 className="title" tabIndex={-1} ref={headingRef}>
            Which kind of {group.label.toLowerCase()}?
          </h2>
          <div className={styles.grid}>
            {group.categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={styles.option}
                onClick={() => {
                  setCategory(c.id);
                  setBrands([]);
                  setStep('brand');
                }}
              >
                <b>{c.label}</b>
                <span>{c.count} {c.count === 1 ? 'product' : 'products'} in the mall</span>
              </button>
            ))}
          </div>
        </>
      ) : null}

      {step === 'brand' && category !== undefined ? (
        <>
          <h2 className="title" tabIndex={-1} ref={headingRef}>
            Any brands you prefer for {categoryName(category).toLowerCase()}?
          </h2>
          <p className="body-sm">Pick one or more, or leave all unticked for any brand.</p>
          <fieldset className={styles.brands}>
            <legend className={styles.srOnly}>Brands</legend>
            {brandsFor(products, category).map((brand) => (
              <Checkbox
                key={brand}
                label={brand}
                checked={brands.includes(brand)}
                onChange={(event) => {
                  setBrands((current) => (event.target.checked ? [...current, brand] : current.filter((b) => b !== brand)));
                }}
              />
            ))}
          </fieldset>
          <p className="body-sm">{matchCount(products, category, brands)} matching products</p>
        </>
      ) : null}

      {step === 'price' && category !== undefined ? (
        <>
          <h2 className="title" tabIndex={-1} ref={headingRef}>
            What is your budget?
          </h2>
          <div className={styles.grid}>
            {priceBands(products, category, brands).map((band) => (
              <button key={band.label} type="button" className={styles.option} onClick={() => { finish(band.maxRupees); }}>
                <b>{band.label}</b>
                <span>{matchCount(products, category, brands, band.maxRupees)} matching products · demo prices</span>
              </button>
            ))}
          </div>
        </>
      ) : null}

      {step === 'added' ? (
        <>
          <h2 className="title" tabIndex={-1} ref={headingRef}>
            Added to your list
          </h2>
          <Card variant="accent">
            <span className={styles.added}>
              <Icon icon={Check} />
              {lastAdded}
            </span>
          </Card>
        </>
      ) : null}

      {error !== undefined ? (
        <Notice variant="error" icon={<Icon icon={TriangleAlert} />}>
          {error}
        </Notice>
      ) : null}

      <div className={styles.row}>
        {step === 'added' ? (
          <>
            <Button variant="primary" leadingIcon={<Icon icon={Plus} />} onClick={restart}>
              Add another item
            </Button>
            <Button onClick={onClose}>Done</Button>
          </>
        ) : (
          <>
            {step !== 'group' ? (
              <Button variant="ghost" leadingIcon={<Icon icon={ArrowLeft} />} onClick={back}>
                Back
              </Button>
            ) : null}
            {step === 'brand' ? (
              <Button variant="primary" trailingIcon={<Icon icon={ArrowRight} />} onClick={() => { setStep('price'); }}>
                {brands.length === 0 ? 'Any brand' : 'Next'}
              </Button>
            ) : null}
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
          </>
        )}
        {category !== undefined && step !== 'added' && step !== 'group' ? (
          <Badge>{categoryName(category)}{brands.length > 0 ? ` · ${brands.join(', ')}` : ''}</Badge>
        ) : null}
      </div>
    </div>
  );
}
