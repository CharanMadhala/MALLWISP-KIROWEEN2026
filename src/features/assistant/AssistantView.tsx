import { lazy, Suspense, useState } from 'react';
import type { ReactNode } from 'react';
import { DEMO_PROMPT } from '../../domain/shopping/demo';
import { MAX_DRAFT_LENGTH, isUnmatched } from '../../domain/shopping/types';
import { BixSprite } from '../../ui/BixSprite/BixSprite';
import { Bubble } from '../../ui/Bubble/Bubble';
import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Chip } from '../../ui/Chip/Chip';
import { Field } from '../../ui/Field/Field';
import { Textarea } from '../../ui/Field/Textarea';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowRight, Info, RefreshCw, Sparkles, TriangleAlert } from '../../ui/icons';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { Divider } from '../../ui/layout/Divider';
import { Row } from '../../ui/layout/Row';
import { Stack } from '../../ui/layout/Stack';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { AiNote } from '../../ui/AiNote/AiNote';
import { Sheet } from '../../ui/Sheet/Sheet';
import { Switch } from '../../ui/Switch/Switch';
import type { AssistantSnapshot } from './assistant-controller';
import { failureMessage } from './assistant-service';
import { ClarificationCard } from './ClarificationCard';
import { ManualEntry } from './ManualEntry';
import type { WizardResult } from '../add-item/wizard-model';
import type { StorePick } from '../../domain/discovery';

const ExampleTripSheet = lazy(() => import('./ExampleTripSheet'));
import styles from './AssistantScreen.module.css';

const EXAMPLES: readonly { label: string; text: string }[] = [
  { label: 'Demo list', text: DEMO_PROMPT },
  { label: 'Idol and kurta', text: 'A brass Ganesha idol under ₹3,000 and a cotton kurta.' },
  { label: 'Tech accessories', text: 'Headphones and a phone cover.' },
];

export interface AssistantViewProps {
  snapshot: AssistantSnapshot;
  draft: string;
  manualOpen: boolean;
  listNames: readonly string[];
  onDraftChange: (text: string) => void;
  onUnderstand: () => void;
  onUseDemo: () => void;
  onAnswer: (text: string) => void;
  onSkip: () => void;
  onContinue: () => void;
  onManualOpenChange: (open: boolean) => void;
  onManualAdd: (result: WizardResult) => string | undefined;
  onManualContinue: () => void;
  /** S12: the stores picked in the Example trip pop-up. */
  onUseExampleTrip: (picks: readonly StorePick[]) => void;
}

function bixFor(snapshot: AssistantSnapshot, draft: string): { pose: 'friendly-wave' | 'thinking' | 'confused'; bubble: string } {
  if (snapshot.phase === 'loading') return { pose: 'thinking', bubble: 'Thinking… splitting your list into items.' };
  if (snapshot.phase === 'clarifying') return { pose: 'thinking', bubble: 'One quick question so I find the right things.' };
  if (snapshot.phase === 'failed') return { pose: 'confused', bubble: 'Hmm, my tablet lost signal. Your text is safe.' };
  if (snapshot.phase === 'ready') return { pose: 'friendly-wave', bubble: "I couldn't match everything, but I kept it all." };
  if (draft.trim() === '') return { pose: 'friendly-wave', bubble: "Tell me what you're shopping for!" };
  return { pose: 'friendly-wave', bubble: "I'll pick out each item, your budget and any brands you like." };
}

/** S12: what the AI note's "More details" link explains. */
function AiLimitsDetails() {
  return (
    <>
      <p className="body-sm">
        Bix uses a small, free AI model to split your sentence into shopping items. It runs on a free plan, so it can be slow
        (up to about 10 seconds), it may ask a short question about an item, and it sometimes cannot answer at all.
      </p>
      <ul className="body-sm">
        <li>
          <b>Use demo list</b> fills a ready list straight away, with no AI.
        </li>
        <li>
          <b>Add items one by one</b> lets you pick a category, brands and a price range from what the demo mall sells.
        </li>
        <li>If the AI does not answer, your text is kept and you can try again or switch to one of the options above.</li>
        <li>The AI only reads your list. Stores, prices and routes always come from the mall data, never from the AI.</li>
      </ul>
    </>
  );
}

/** Screen 2 without any state of its own (apart from the details sheet), so every state can be rendered and tested. */
export function AssistantView(props: AssistantViewProps): ReactNode {
  const { snapshot, draft, manualOpen } = props;
  const [tripOpen, setTripOpen] = useState(false);
  const busy = snapshot.phase === 'loading';
  const editable = snapshot.phase === 'idle' || snapshot.phase === 'failed';
  const tooLong = draft.length > MAX_DRAFT_LENGTH;
  const canUnderstand = draft.trim() !== '' && !tooLong && !busy && snapshot.phase !== 'clarifying' && snapshot.phase !== 'ready';
  const bix = bixFor(snapshot, draft);
  const unmatched = snapshot.items.filter(isUnmatched);
  const hint =
    draft.trim() === ''
      ? 'Start typing, or tap an example below.'
      : draft.length > 900
        ? `${String(draft.length)} of ${String(MAX_DRAFT_LENGTH)} characters`
        : 'Bix will split this into items you can check on the next screen.';

  return (
    <>
      <Sheet
        open={tripOpen}
        label="Example trip"
        onClose={() => {
          setTripOpen(false);
        }}
      >
        {tripOpen ? (
          <Suspense fallback={<Loader label="Loading the stores" />}>
            <ExampleTripSheet
              onUse={(picks) => {
                setTripOpen(false);
                props.onUseExampleTrip(picks);
              }}
              onClose={() => {
                setTripOpen(false);
              }}
            />
          </Suspense>
        ) : null}
      </Sheet>
      <Stack size="sm">
        <Eyebrow>Shopping assistant</Eyebrow>
        <h1 className="h1" tabIndex={-1}>
          What do you need today?
        </h1>
        <p className="lede">Describe everything in one go. Mention budgets, brands, materials or who it is for.</p>
      </Stack>
      <div className={styles.assist}>
        <Stack>
          {(snapshot.phase === 'clarifying' || busy) && snapshot.question !== undefined ? (
            <ClarificationCard
              key={`${snapshot.question.itemId}-${String(snapshot.question.round)}`}
              question={snapshot.question}
              busy={busy}
              failure={snapshot.failure}
              onAnswer={props.onAnswer}
              onSkip={props.onSkip}
            />
          ) : null}
          {snapshot.phase === 'failed' && snapshot.failure !== undefined ? (
            <Notice
              variant="error"
              icon={<Icon icon={TriangleAlert} />}
              title="Bix couldn't reach the assistant right now"
            >
              {failureMessage(snapshot.failure)}
            </Notice>
          ) : null}
          {snapshot.phase === 'ready' && unmatched.length > 0 ? (
            <Notice
              variant="warning"
              icon={<Icon icon={Info} />}
              title={unmatched.length === 1 ? 'One item is not in the demo catalogue' : 'Some items are not in the demo catalogue'}
            >
              {`${unmatched.map((item) => `"${item.name}"`).join(', ')} has no matching demonstration catalogue entry. You can keep ${unmatched.length === 1 ? 'it' : 'them'} on your list as a note, or remove ${unmatched.length === 1 ? 'it' : 'them'} on the next screen.`}
            </Notice>
          ) : null}
          <Card>
            <Stack>
              <AiNote detailsTitle="About the AI in this demo" details={<AiLimitsDetails />}>
                The AI in this demo is limited and can be slow. For the smoothest run, use the demo list or add items one by one.
              </AiNote>
              <Field label="Your shopping list" htmlFor="assistant-prompt" hint={hint}>
                <Textarea
                  value={draft}
                  maxLength={MAX_DRAFT_LENGTH}
                  placeholder="For example: running shoes under ₹4,000, a formal shirt for office and a birthday gift under ₹2,000"
                  disabled={!editable}
                  onChange={(event) => {
                    props.onDraftChange(event.target.value);
                  }}
                />
              </Field>
              <Stack size="sm">
                <Eyebrow>Examples</Eyebrow>
                <Row>
                  {EXAMPLES.map((example) => (
                    <Chip
                      key={example.label}
                      pressed={draft === example.text}
                      disabled={!editable}
                      onClick={() => {
                        // S12: pressing the selected chip again clears the text.
                        props.onDraftChange(draft === example.text ? '' : example.text);
                      }}
                    >
                      {example.label}
                    </Chip>
                  ))}
                  {/* S12: a ready trip of five stores, one per floor, picked from a pop-up instead of typed. */}
                  <Chip
                    pressed={false}
                    disabled={!editable}
                    onClick={() => {
                      setTripOpen(true);
                    }}
                  >
                    Example trip: 5 stores
                  </Chip>
                </Row>
              </Stack>
              <Divider />
              <Switch
                label="Add items one by one instead"
                checked={manualOpen}
                onChange={(event) => {
                  props.onManualOpenChange(event.target.checked);
                }}
              />
              {manualOpen ? (
                <ManualEntry listNames={props.listNames} onAdd={props.onManualAdd} onContinue={props.onManualContinue} />
              ) : null}
              {busy ? (
                <div className={styles.working} aria-live="polite">
                  <Loader label="Working" />
                  <span>Bix is reading your list…</span>
                </div>
              ) : snapshot.phase === 'ready' ? (
                <Row>
                  <Button variant="primary" trailingIcon={<Icon icon={ArrowRight} />} onClick={props.onContinue}>
                    Continue to my list
                  </Button>
                </Row>
              ) : (
                <Row>
                  {snapshot.phase === 'failed' ? (
                    <Button
                      variant="primary"
                      leadingIcon={<Icon icon={RefreshCw} />}
                      disabled={!canUnderstand}
                      onClick={props.onUnderstand}
                    >
                      Try again
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      trailingIcon={<Icon icon={ArrowRight} />}
                      disabled={!canUnderstand}
                      onClick={props.onUnderstand}
                    >
                      Understand my list
                    </Button>
                  )}
                  <Button leadingIcon={<Icon icon={Sparkles} />} disabled={busy} onClick={props.onUseDemo}>
                    Use demo list
                  </Button>
                </Row>
              )}
            </Stack>
          </Card>
        </Stack>
        <aside className={styles.side} aria-label="Bix">
          <Bubble>{bix.bubble}</Bubble>
          <BixSprite pose={bix.pose} size={160} />
        </aside>
      </div>
    </>
  );
}
