import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { Candidate, FloorInput } from '../../domain/location';
import { Badge } from '../../ui/Badge/Badge';
import { BixSprite } from '../../ui/BixSprite/BixSprite';
import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Chip } from '../../ui/Chip/Chip';
import { AiNote } from '../../ui/AiNote/AiNote';
import { Field } from '../../ui/Field/Field';
import { Input } from '../../ui/Field/Input';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowLeft, ArrowRight, ArrowUpDown, Check, CircleHelp, Layers, List, MapPin, MousePointerClick, RefreshCw, Store, TriangleAlert } from '../../ui/icons';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { NightScope } from '../../ui/layout/NightScope';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { SearchField } from '../../ui/Field/SearchField';
import { Tabs } from '../../ui/Tabs/Tabs';
import type { LocationState } from './location-state';
import styles from './LocationScreen.module.css';

/** S12: what the Start point AI note's "More details" explains. */
function LocationAiDetails() {
  return (
    <>
      <p className="body-sm">
        Bix first matches what you type against the mall's pillars, lifts, stores and other landmarks, on your device. Only when a
        sentence is unclear does a small, free AI model help pick from the closest landmarks. It runs on a free plan, so it can be slow
        (up to about 10 seconds) and it sometimes cannot answer at all.
      </p>
      <ul className="body-sm">
        <li>
          <b>The examples</b> are matched on your device, with no AI.
        </li>
        <li>
          <b>Choose a landmark</b> and <b>Tap the map</b> never use the AI.
        </li>
        <li>If the AI does not answer, your text is kept and you can try again or use one of the options above.</li>
        <li>The AI only reads your sentence. Landmarks, floors and routes always come from the mall data, never from the AI.</li>
      </ul>
    </>
  );
}

export const EXAMPLES = [
  'I\'m in the basement near pillar B12',
  'Outside Nike on the first floor',
  'Near the lift beside the food court',
];

export interface LocationViewProps {
  status: 'loading' | 'error' | 'ready';
  state: LocationState;
  floors: readonly FloorInput[];
  /** Options for the manual list on `state.floor`, already filtered by `search`. */
  options: readonly Candidate[];
  /** How many matches the list cut off; shows a hint to search. */
  hiddenOptions?: number;
  search: string;
  /** Result of the last map tap, if the shopper tapped somewhere with no walkable point close by. */
  tapMessage: string | undefined;
  /** The lazy map. Rendered inside the night panel. */
  map: ReactNode;
  onText: (text: string) => void;
  /** S12: pressing the selected example chip again clears the text and any result. */
  onClear: () => void;
  onFind: () => void;
  onSelect: (id: string) => void;
  onUseSelected: () => void;
  onPick: (candidate: Candidate) => void;
  onConfirm: () => void;
  onReject: () => void;
  onManual: (mode: 'none' | 'list' | 'tap') => void;
  onFloor: (floor: string) => void;
  onSearch: (search: string) => void;
  onBack: () => void;
  onRetry: () => void;
}

function floorName(floors: readonly FloorInput[], id: string): string {
  return floors.find((f) => f.id === id)?.shortName ?? id;
}

function CandidateRadio(props: { c: Candidate; checked: boolean; floors: readonly FloorInput[]; name: string; onSelect: () => void }) {
  const { c } = props;
  return (
    <label className={styles.radioCard}>
      <input type="radio" name={props.name} value={c.id} checked={props.checked} onChange={props.onSelect} />
      <Card selected={props.checked}>
        <span className={styles.cardBody}>
          <Icon icon={c.kind === 'store' ? Store : MapPin} />
          <span className={styles.cardText}>
            <b>{c.name}</b>
            <span className={styles.sub}>
              {floorName(props.floors, c.floor)} · {c.description}
            </span>
          </span>
        </span>
      </Card>
    </label>
  );
}

/** Screen 7 without state of its own, so every state can be rendered and tested. */
export function LocationView(props: LocationViewProps): ReactNode {
  const { state, floors, status } = props;
  const busy = state.phase === 'resolving';
  const ready = status === 'ready';
  const showList = ready && (state.manual === 'list' || state.phase === 'ai-unavailable' || state.phase === 'needs-detail');
  const chosen = state.chosen;
  const confirming = state.phase === 'confirm' && chosen !== undefined;
  const showCandidates = !confirming && state.candidates.length > 0 && (state.phase === 'candidates' || state.phase === 'ai-unavailable');
  const resultRef = useRef<HTMLDivElement>(null);
  const candidatesRef = useRef<HTMLFieldSetElement>(null);

  // S12: a found place or a candidate list appears below the form. Bring it into view and focus it, so the shopper
  // sees the "Yes, this is me" step (smooth scroll unless the shopper asked for reduced motion).
  useEffect(() => {
    const target = confirming ? resultRef.current : showCandidates ? candidatesRef.current : null;
    if (target === null) return;
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof target.scrollIntoView === 'function') target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    target.focus({ preventScroll: true });
  }, [confirming, showCandidates, chosen?.id]);  const bixLine = confirming ? 'Found you! Is this right?' : state.manual === 'tap' ? 'Tap the map where you are.' : 'Tell me what you can see.';

  return (
    <>
      <div className={styles.head}>
        <Eyebrow>Starting location</Eyebrow>
        <h1 className="h1" tabIndex={-1}>
          Where are you in the mall right now?
        </h1>
        <p className="lede">
          Mention a floor, a store, a pillar number, a lift or anything you can see. Bix will match it and ask you to confirm.
        </p>
      </div>

      {status === 'loading' ? (
        <div className={styles.working} aria-live="polite">
          <Loader label="Loading the mall map" />
          <span>Bix is opening the mall map…</span>
        </div>
      ) : null}
      {status === 'error' ? (
        <>
          <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="The mall map did not load">
            Your list and choices are safe. Try again, or go back to discovery.
          </Notice>
          <div className={styles.row}>
            <Button variant="primary" leadingIcon={<Icon icon={RefreshCw} />} onClick={props.onRetry}>
              Try again
            </Button>
            <Button variant="ghost" leadingIcon={<Icon icon={ArrowLeft} />} onClick={props.onBack}>
              Back to discovery
            </Button>
          </div>
        </>
      ) : null}

      {ready ? (
        <div className={styles.loc}>
          <div className={styles.col}>
            <Card>
              <form
                className={styles.col}
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!busy) props.onFind();
                }}
              >
                <AiNote detailsTitle="About the AI on this screen" details={<LocationAiDetails />}>
                  The AI in this demo is limited and can be slow. It is used only when you type a sentence; the examples, the search and the map work without it.
                </AiNote>
                <Field
                  label="Describe where you are"
                  htmlFor="where"
                  hint={'Examples: "outside Nike on the first floor", "near the lift beside the food court".'}
                >
                  <Input
                    value={state.text}
                    maxLength={1000}
                    autoComplete="off"
                    onChange={(event) => {
                      props.onText(event.target.value);
                    }}
                  />
                </Field>
                <div className={styles.row} role="group" aria-label="Examples">
                  {EXAMPLES.map((example) => (
                    <Chip
                      key={example}
                      pressed={state.text === example}
                      disabled={busy}
                      onClick={() => {
                        if (state.text === example) props.onClear();
                        else props.onText(example);
                      }}
                    >
                      {example}
                    </Chip>
                  ))}
                </div>
                <div className={styles.row}>
                  <Button variant="primary" type="submit" blocked={busy} trailingIcon={<Icon icon={ArrowRight} />}>
                    Find me
                  </Button>
                  <Button
                    leadingIcon={<Icon icon={List} />}
                    selected={state.manual === 'list'}
                    onClick={() => {
                      props.onManual(state.manual === 'list' ? 'none' : 'list');
                    }}
                  >
                    Choose a landmark
                  </Button>
                  <Button
                    leadingIcon={<Icon icon={MousePointerClick} />}
                    selected={state.manual === 'tap'}
                    onClick={() => {
                      props.onManual(state.manual === 'tap' ? 'none' : 'tap');
                    }}
                  >
                    Tap the map
                  </Button>
                </div>
                {busy ? (
                  <div className={styles.working} aria-live="polite">
                    <Loader label="Matching" />
                    <span>Matching your description to mall landmarks…</span>
                  </div>
                ) : null}
              </form>
            </Card>

            {confirming ? (
              <div ref={resultRef} className={styles.result} tabIndex={-1} aria-label="Your start point was found">
              <Card variant="accent">
                <Badge variant="ok">
                  <Icon icon={Check} />
                  {state.confidence === 'exact' ? 'Exact match' : 'Likely match'}
                </Badge>
                <h2 className="h2">
                  {chosen.name} · {floorName(floors, chosen.floor)}
                </h2>
                <p className={styles.desc}>{chosen.description}</p>
                <div className={styles.row}>
                  <Button variant="primary" leadingIcon={<Icon icon={Check} />} onClick={props.onConfirm}>
                    Yes, this is me
                  </Button>
                  <Button variant="ghost" onClick={props.onReject}>
                    Not right
                  </Button>
                </div>
              </Card>
              </div>
            ) : null}
            {confirming ? (
              <div className={styles.confirmBar} aria-hidden="true">
                <span>
                  <b>{chosen.name}</b> · {floorName(floors, chosen.floor)}
                </span>
                <Button variant="primary" size="sm" tabIndex={-1} leadingIcon={<Icon icon={Check} />} onClick={props.onConfirm}>
                  Yes, this is me
                </Button>
              </div>
            ) : null}

            {showCandidates ? (
              <fieldset className={styles.candidates} ref={candidatesRef} tabIndex={-1}>
                <legend>{state.question ?? 'Which of these is closest to you?'}</legend>
                {state.candidates.map((c) => (
                  <CandidateRadio
                    key={c.id}
                    c={c}
                    floors={floors}
                    name="start-candidate"
                    checked={state.selectedId === c.id}
                    onSelect={() => {
                      props.onSelect(c.id);
                    }}
                  />
                ))}
                <Button
                  variant="primary"
                  className={styles.found}
                  blocked={state.selectedId === undefined}
                  onClick={props.onUseSelected}
                >
                  Use this place
                </Button>
              </fieldset>
            ) : null}

            {state.phase === 'needs-detail' ? (
              <Notice variant="warning" icon={<Icon icon={CircleHelp} />} title="I couldn't match that to a place">
                {state.question ?? 'Can you name a store, floor or pillar number you can see? Or choose from the list.'}
              </Notice>
            ) : null}
            {state.phase === 'ai-unavailable' && state.message !== undefined ? (
              <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="The assistant is unavailable">
                {state.message}
              </Notice>
            ) : null}
            {props.tapMessage !== undefined ? (
              <Notice variant="warning" icon={<Icon icon={CircleHelp} />}>
                {props.tapMessage}
              </Notice>
            ) : null}

            {showList ? (
              <Card>
                <div className={styles.listHead}>
                  <div className={`${styles.row} ${styles.between}`}>
                    <h2 className="title">Choose a nearby landmark</h2>
                    <Tabs
                      ariaLabel="Floor"
                      idPrefix="start-floor"
                      items={floors.map((f) => ({ id: f.id, label: f.id, ariaLabel: f.shortName }))}
                      selectedId={state.floor}
                      onChange={props.onFloor}
                    />
                  </div>
                  <SearchField
                    aria-label="Search stores, lifts or a pillar number"
                    placeholder="Search, for example B12 or lift"
                    value={props.search}
                    onChange={(event) => {
                      props.onSearch(event.target.value);
                    }}
                  />
                </div>
                <fieldset className={`${styles.candidates} ${styles.options}`}>
                  <legend className={styles.srOnly}>Places on {floorName(floors, state.floor)}</legend>
                  {props.options.length === 0 ? <p className="body-sm">Nothing matches on this floor. Try another floor or search.</p> : null}
                  {props.options.map((c) => (
                    <label key={c.id} className={styles.radioCard}>
                      <input
                        type="radio"
                        name="start-landmark"
                        value={c.id}
                        checked={state.chosen?.id === c.id}
                        onChange={() => {
                          props.onPick(c);
                        }}
                      />
                      <Card selected={state.chosen?.id === c.id}>
                        <span className={styles.cardBody}>
                          <Icon icon={c.kind === 'store' ? Store : c.id.includes('-LIFT-') || c.id.includes('-ESC-') || c.id.includes('-STAIR-') ? ArrowUpDown : MapPin} />
                          <span className={styles.cardText}>
                            <b>{c.name}</b>
                          </span>
                        </span>
                      </Card>
                    </label>
                  ))}
                  {(props.hiddenOptions ?? 0) > 0 ? (
                    <p className="body-sm">{props.hiddenOptions} more not shown. Type in the search box to narrow the list.</p>
                  ) : null}
                </fieldset>
              </Card>
            ) : null}
          </div>

          <NightScope className={styles.mapPanel}>
            <div className={`${styles.row} ${styles.between}`}>
              <Badge>
                <Icon icon={Layers} />
                {floorName(floors, state.floor)}
              </Badge>
              <Badge>Schematic map</Badge>
            </div>
            {state.manual === 'tap' ? (
              <p className={styles.tapHelp}>Tap the map where you are. It snaps to the nearest walkable point.</p>
            ) : null}
            <div className={styles.mapBox}>{props.map}</div>
            <div className={styles.bixRow}>
              <span className={styles.bixTile}>
                <BixSprite pose="pointing" size={64} decorative />
              </span>
              <p>&ldquo;{bixLine}&rdquo;</p>
            </div>
          </NightScope>
        </div>
      ) : null}

      <p className={styles.srOnly} role="status" aria-live="polite">
        {confirming ? `Found ${chosen.name} on ${floorName(floors, chosen.floor)}. Please confirm.` : busy ? 'Matching your description' : ''}
      </p>

      <div className={styles.actionbar}>
        <p>You&apos;ll confirm your start before any route is planned.</p>
        <Button variant="ghost" leadingIcon={<Icon icon={ArrowLeft} />} onClick={props.onBack}>
          Back
        </Button>
      </div>
    </>
  );
}
