import { useState } from 'react';
import type { ReactNode } from 'react';

import type { Candidate } from '../../domain/location';
import type { FacilityOption } from '../../domain/navigation';
import { Badge } from '../../ui/Badge/Badge';
import { HideBixSwitch } from '../../ui/BixSprite/HideBixSwitch';
import { Button } from '../../ui/Button/Button';
import { Chip } from '../../ui/Chip/Chip';
import { Field } from '../../ui/Field/Field';
import { Input } from '../../ui/Field/Input';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowLeftRight, Check, Coffee, Info, List, MapPinOff, MousePointerClick, Pause, SkipForward } from '../../ui/icons';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { RadioGroup } from '../../ui/RadioGroup/RadioGroup';
import { Sheet } from '../../ui/Sheet/Sheet';
import type { LocationState } from '../location/location-state';
import type { StopChoice } from './model';
import styles from './NavigationScreen.module.css';

interface MoreSheetProps {
  open: boolean;
  onClose: () => void;
  canChange: boolean;
  onSomewhereElse: () => void;
  onSkip: () => void;
  onChangeNext: () => void;
  onFacility: () => void;
  onPause: () => void;
}

function Action(props: { icon: ReactNode; title: string; hint: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={styles.action} disabled={props.disabled} onClick={props.onClick}>
      {props.icon}
      <span>
        {props.title}
        <small>{props.hint}</small>
      </span>
    </button>
  );
}

/** Screen 10: the in-journey controls that are not the two main buttons. */
export function MoreSheet(props: MoreSheetProps) {
  return (
    <Sheet open={props.open} label="More actions" onClose={props.onClose}>
      <h2 className="h2">More actions</h2>
      <div className={styles.actions}>
        <Action icon={<Icon icon={MapPinOff} />} title="I'm somewhere else" hint="Tell Bix where you are; the route is recalculated" onClick={props.onSomewhereElse} />
        <Action icon={<Icon icon={SkipForward} />} title="Skip destination" hint="Remove the next stop from your route" disabled={!props.canChange} onClick={props.onSkip} />
        <Action icon={<Icon icon={ArrowLeftRight} />} title="Change next destination" hint="Pick a different stop to visit next" disabled={!props.canChange} onClick={props.onChangeNext} />
        <Action icon={<Icon icon={Coffee} />} title="Add a facility stop" hint="Refreshments, washroom or seating" onClick={props.onFacility} />
        <Action icon={<Icon icon={Pause} />} title="Pause journey" hint="Keeps your progress and list" onClick={props.onPause} />
      </div>
      <HideBixSwitch />
      <Button variant="ghost" onClick={props.onClose}>
        Close
      </Button>
    </Sheet>
  );
}

interface NextSheetProps {
  open: boolean;
  stops: readonly StopChoice[];
  onClose: () => void;
  onPick: (stopId: string) => void;
}

export function NextSheet(props: NextSheetProps) {
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const value = picked ?? props.stops[0]?.id ?? '';
  return (
    <Sheet open={props.open} label="Change next destination" onClose={props.onClose}>
      <h2 className="h2">Visit which stop next?</h2>
      <RadioGroup
        legend="Next stop"
        value={value}
        onChange={setPicked}
        options={props.stops.map((stop) => ({ value: stop.id, label: `${stop.name} · ${stop.floorName}` }))}
      />
      <div className={styles.row}>
        <Button
          variant="primary"
          onClick={() => {
            props.onPick(value);
            setPicked(undefined);
          }}
        >
          Update route
        </Button>
        <Button variant="ghost" onClick={props.onClose}>
          Cancel
        </Button>
      </div>
    </Sheet>
  );
}

interface FacilitySheetProps {
  open: boolean;
  options: readonly FacilityOption[];
  message: string | undefined;
  onClose: () => void;
  onAdd: (type: string) => void;
}

export function FacilitySheet(props: FacilitySheetProps) {
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const value = picked ?? props.options[0]?.type ?? '';
  return (
    <Sheet open={props.open} label="Add a facility stop" onClose={props.onClose}>
      <h2 className="h2">Add a stop on the way</h2>
      <p className="body-sm">Bix adds it where it adds the least walking. It does not count towards your 8 stores.</p>
      <div className={styles.row} role="group" aria-label="Kind of stop">
        {props.options.map((option) => (
          <Chip
            key={option.type}
            pressed={value === option.type}
            onClick={() => {
              setPicked(option.type);
            }}
          >
            {option.label}
          </Chip>
        ))}
      </div>
      {props.message !== undefined ? (
        <Notice variant="warning" icon={<Icon icon={Info} />}>
          {props.message}
        </Notice>
      ) : null}
      <div className={styles.row}>
        <Button
          variant="primary"
          blocked={value === ''}
          onClick={() => {
            props.onAdd(value);
          }}
        >
          Add stop
        </Button>
        <Button variant="ghost" onClick={props.onClose}>
          Cancel
        </Button>
      </div>
    </Sheet>
  );
}

export interface RelocateSheetProps {
  open: boolean;
  state: LocationState;
  floors: readonly { id: string; shortName: string; name: string }[];
  options: readonly Candidate[];
  hiddenOptions: number;
  search: string;
  /** False when the map cannot show a tap target (map unavailable). */
  canTap: boolean;
  message: string | undefined;
  onText: (text: string) => void;
  onFind: () => void;
  onSelect: (id: string) => void;
  onUseSelected: () => void;
  onPick: (candidate: Candidate) => void;
  onConfirm: () => void;
  onReject: () => void;
  onManual: (mode: 'none' | 'list' | 'tap') => void;
  onFloor: (floor: string) => void;
  onSearch: (text: string) => void;
  onClose: () => void;
}

function floorShort(floors: RelocateSheetProps['floors'], id: string): string {
  return floors.find((f) => f.id === id)?.name ?? id;
}

/** "I'm somewhere else" and the resume check: describe, choose a landmark or tap the map; the shopper always confirms. */
export function RelocateSheet(props: RelocateSheetProps) {
  const { state } = props;
  const busy = state.phase === 'resolving';
  const chosen = state.chosen;
  const confirming = state.phase === 'confirm' && chosen !== undefined;
  return (
    <Sheet open={props.open} label="Where are you now?" onClose={props.onClose}>
      <h2 className="h2">Where are you now?</h2>
      <form
        className={styles.sheetForm}
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) props.onFind();
        }}
      >
        <Field label="Describe what you can see" htmlFor="relocate-text" hint={'For example "near Puma on the first floor" or "pillar B12".'}>
          <Input
            value={state.text}
            maxLength={1000}
            autoComplete="off"
            onChange={(event) => {
              props.onText(event.target.value);
            }}
          />
        </Field>
        <div className={styles.row}>
          <Button variant="primary" type="submit" blocked={busy}>
            Find me
          </Button>
          <Button
            leadingIcon={<Icon icon={List} />}
            selected={state.manual === 'list'}
            onClick={() => {
              props.onManual(state.manual === 'list' ? 'none' : 'list');
            }}
          >
            Choose a nearby landmark
          </Button>
          {props.canTap ? (
            <Button
              leadingIcon={<Icon icon={MousePointerClick} />}
              onClick={() => {
                props.onManual('tap');
              }}
            >
              Tap the map
            </Button>
          ) : null}
        </div>
      </form>
      {busy ? (
        <div className={styles.working} aria-live="polite">
          <Loader label="Matching" />
          <span>Matching your description to mall landmarks…</span>
        </div>
      ) : null}
      {props.message !== undefined ? (
        <Notice variant="warning" icon={<Icon icon={Info} />}>
          {props.message}
        </Notice>
      ) : null}
      {state.message !== undefined ? (
        <Notice variant="warning" icon={<Icon icon={Info} />}>
          {state.message}
        </Notice>
      ) : null}
      {state.question !== undefined && state.phase !== 'confirm' ? <p className="body-sm">{state.question}</p> : null}

      {state.phase === 'candidates' ? (
        <>
          <RadioGroup
            legend="Which of these is you?"
            options={state.candidates.map((c) => ({ value: c.id, label: `${c.name} · ${floorShort(props.floors, c.floor)}` }))}
            value={state.selectedId ?? ''}
            onChange={props.onSelect}
          />
          <div>
            <Button variant="primary" blocked={state.selectedId === undefined} onClick={props.onUseSelected}>
              Use this place
            </Button>
          </div>
        </>
      ) : null}

      {state.manual === 'list' ? (
        <div className={styles.sheetForm}>
          <div className={styles.row} role="group" aria-label="Floor">
            {props.floors.map((floor) => (
              <Chip
                key={floor.id}
                pressed={state.floor === floor.id}
                onClick={() => {
                  props.onFloor(floor.id);
                }}
              >
                {floor.shortName}
              </Chip>
            ))}
          </div>
          <Field label="Search this floor" htmlFor="relocate-search">
            <Input
              value={props.search}
              autoComplete="off"
              onChange={(event) => {
                props.onSearch(event.target.value);
              }}
            />
          </Field>
          <ul className={styles.optionList} aria-label="Landmarks on this floor">
            {props.options.map((option) => (
              <li key={option.id}>
                <Button
                  variant="ghost"
                  block
                  onClick={() => {
                    props.onPick(option);
                  }}
                >
                  {option.name}
                </Button>
              </li>
            ))}
          </ul>
          {props.hiddenOptions > 0 ? <p className="body-sm">{String(props.hiddenOptions)} more. Type in the search box to narrow the list.</p> : null}
        </div>
      ) : null}

      {confirming ? (
        <div className={styles.confirmCard}>
          <Badge variant="ok">
            <Icon icon={Check} />
            {state.confidence === 'exact' ? 'Exact match' : 'Likely match'}
          </Badge>
          <p>
            <b>{chosen.name}</b> · {floorShort(props.floors, chosen.floor)}
          </p>
          <p className="body-sm">{chosen.description}</p>
          <div className={styles.row}>
            <Button variant="primary" onClick={props.onConfirm}>
              Yes, this is me
            </Button>
            <Button variant="ghost" onClick={props.onReject}>
              Not right
            </Button>
          </div>
        </div>
      ) : null}
      <div>
        <Button variant="ghost" onClick={props.onClose}>
          Cancel
        </Button>
      </div>
    </Sheet>
  );
}
