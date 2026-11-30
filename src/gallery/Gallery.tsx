import { useState } from 'react';
import type { ReactNode } from 'react';

import { Badge } from '../ui/Badge/Badge';
import { BrandMark } from '../ui/BrandMark/BrandMark';
import { Button } from '../ui/Button/Button';
import { Card } from '../ui/Card/Card';
import { Checkbox } from '../ui/Checkbox/Checkbox';
import { Chip } from '../ui/Chip/Chip';
import { ConfirmDialog } from '../ui/ConfirmDialog/ConfirmDialog';
import { Field } from '../ui/Field/Field';
import { Input } from '../ui/Field/Input';
import { SearchField } from '../ui/Field/SearchField';
import { Textarea } from '../ui/Field/Textarea';
import { Footer } from '../ui/Footer/Footer';
import { Header } from '../ui/Header/Header';
import { Icon } from '../ui/Icon/Icon';
import {
  ArrowRight,
  Check,
  CircleCheck,
  CircleHelp,
  Clock,
  Footprints,
  Info,
  MapPin,
  TriangleAlert,
  ZoomIn,
} from '../ui/icons';
import { Divider } from '../ui/layout/Divider';
import { Eyebrow } from '../ui/layout/Eyebrow';
import { Grid } from '../ui/layout/Grid';
import { Highlight } from '../ui/layout/Highlight';
import { Main } from '../ui/layout/Main';
import { NightScope } from '../ui/layout/NightScope';
import { PageFrame } from '../ui/layout/PageFrame';
import { Row } from '../ui/layout/Row';
import { Stack } from '../ui/layout/Stack';
import { Loader } from '../ui/Loader/Loader';
import { Notice } from '../ui/Notice/Notice';
import { RadioGroup } from '../ui/RadioGroup/RadioGroup';
import { Switch } from '../ui/Switch/Switch';
import { Tabs } from '../ui/Tabs/Tabs';
import { Tile } from '../ui/Tile/Tile';
import { Tooltip } from '../ui/Tooltip/Tooltip';

const FLOORS = [
  { id: 'lgf', label: 'LGF' },
  { id: 'ugf', label: 'UGF' },
  { id: 'ff', label: 'FF' },
  { id: 'sf', label: 'SF' },
  { id: 'tf', label: 'TF' },
];

const WAYS = [
  { value: 'escalators', label: 'Escalators' },
  { value: 'lifts', label: 'Lifts' },
  { value: 'stairs', label: 'Public stairs' },
  { value: 'closed', label: 'Closed option', disabled: true },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <Stack>
        <h3 className="title">{title}</h3>
        {children}
      </Stack>
    </section>
  );
}

/** Every shared component in every documented state. Rendered once on a light surface and once on night. */
function Components({ zone }: { zone: 'light' | 'night' }) {
  const [floor, setFloor] = useState('ugf');
  const [way, setWay] = useState('lifts');
  const [liftChip, setLiftChip] = useState(true);
  const [washChip, setWashChip] = useState(false);
  const [chosen, setChosen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <Stack size="lg">
      <Section title="Buttons">
        <Row>
          <Button variant="primary" trailingIcon={<Icon icon={ArrowRight} />}>
            Primary
          </Button>
          <Button>Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button size="sm">Small</Button>
          <Button variant="primary" size="lg">
            Large
          </Button>
          <Button iconOnly aria-label="Zoom in" leadingIcon={<Icon icon={ZoomIn} />} />
          <Button selected leadingIcon={<Icon icon={Check} />}>
            Selected
          </Button>
        </Row>
        <Row>
          <Button variant="primary" disabled>
            Disabled primary
          </Button>
          <Button disabled>Disabled</Button>
          <Button blocked>Blocked</Button>
          <Button
            variant="primary"
            aria-pressed={chosen}
            onClick={() => setChosen((value) => !value)}
            leadingIcon={chosen ? <Icon icon={Check} /> : undefined}
          >
            {chosen ? 'Chosen' : 'Choose'}
          </Button>
        </Row>
        <Button block>Block button</Button>
      </Section>

      <Section title="Inputs">
        <Field label="Item name" htmlFor={`${zone}-item`} hint="Hint text sits below.">
          <Input placeholder="e.g. Running shoes" />
        </Field>
        <Field label="Disabled field" htmlFor={`${zone}-disabled`}>
          <Input disabled defaultValue="Disabled" />
        </Field>
        <Field label="Budget" htmlFor={`${zone}-error`} error="Enter a number, like 4,000">
          <Input defaultValue="four k" />
        </Field>
        <Field label="Search field" htmlFor={`${zone}-search`}>
          <SearchField placeholder="Where are you?" kbdHint="Ctrl K" />
        </Field>
        <Field label="Text area" htmlFor={`${zone}-area`}>
          <Textarea placeholder="Describe your shopping list" />
        </Field>
      </Section>

      <Section title="Selection controls">
        <Checkbox label="Bought" defaultChecked />
        <Checkbox label="Compare" />
        <Checkbox label="Unavailable" disabled />
        <RadioGroup
          legend="Moving between floors"
          name={`${zone}-ways`}
          options={WAYS}
          value={way}
          onChange={setWay}
          layout="row"
        />
        <Switch label="Show other floors" defaultChecked />
        <Switch label="Switch off" />
        <Switch label="Disabled switch" disabled />
        <Row>
          <Chip pressed={liftChip} onClick={() => setLiftChip((value) => !value)}>
            Lifts
          </Chip>
          <Chip pressed={washChip} onClick={() => setWashChip((value) => !value)}>
            Washrooms
          </Chip>
          <Chip pressed={false} disabled>
            Disabled chip
          </Chip>
        </Row>
      </Section>

      <Section title="Tabs">
        <Tabs
          ariaLabel={`Floor ${zone}`}
          items={FLOORS}
          selectedId={floor}
          onChange={setFloor}
          idPrefix={`${zone}-floor`}
        />
        <p className="body-sm">Selected floor: {floor}</p>
      </Section>

      <Section title="Badges">
        <Row>
          <Badge>Demo price</Badge>
          <Badge variant="accent">Budget 4,000</Badge>
          <Badge variant="ok">Exact match</Badge>
          <Badge variant="warning">Approximate</Badge>
          <Badge variant="dot">Prototype data</Badge>
        </Row>
      </Section>

      <Section title="Tooltip and loader">
        <Row>
          <Tooltip label="Why this match?">Matches: demo brand, running, under the budget</Tooltip>
          <Loader />
        </Row>
      </Section>

      <Section title="Press tiles">
        <Grid columns={3}>
          <Tile label="Distance" icon={<Icon icon={Footprints} />} value="420 m" caption="walking" />
          <Tile label="Time" icon={<Icon icon={Clock} />} value="9 min" variant="accent" />
          <Tile label="Stops" icon={<Icon icon={MapPin} />} value="3" variant="inverse" />
          <Tile label="Step 1" value="Demo heading" valueSize="welcome" caption="Fixed demo text." />
        </Grid>
      </Section>

      <Section title="Cards">
        <Grid columns={2}>
          <Card>
            <b>Static card</b>
            <p className="body-sm">Content container.</p>
          </Card>
          <Card variant="interactive" href="#interactive-link">
            <b>Interactive link card</b>
            <span className="body-sm">Lifts on hover.</span>
          </Card>
          <Card variant="paper">
            <b>Paper card</b>
            <p className="body-sm">Quiet panel.</p>
          </Card>
          <Card variant="accent">
            <b>Accent card</b>
            <p className="body-sm">Soft tint panel.</p>
          </Card>
          <Card selected>
            <b>Selected card</b>
            <p className="body-sm">Chosen item.</p>
          </Card>
          <Card
            variant="interactive"
            onClick={() => setChosen((value) => !value)}
            selected={chosen}
            meta="420 m · 9 min"
          >
            <b>Interactive button card</b>
            <span className="body-sm">Press to toggle.</span>
          </Card>
          <Card
            meta={
              <>
                <span>420 m · 9 min</span>
                <Button size="sm" variant="ghost">
                  Pause
                </Button>
              </>
            }
          >
            <b>Card with meta row</b>
            <p className="body-sm">Hairline divider above.</p>
          </Card>
        </Grid>
      </Section>

      <Section title="Confirm dialog">
        <Row>
          <Button onClick={() => setConfirmOpen(true)}>Open confirm dialog</Button>
        </Row>
        <ConfirmDialog
          open={confirmOpen}
          title="Start over?"
          message="This clears your list and journey on this device."
          confirmLabel="Start over"
          cancelLabel="Cancel"
          onConfirm={() => setConfirmOpen(false)}
          onCancel={() => setConfirmOpen(false)}
        />
      </Section>

      <Section title="Notices">
        <Notice variant="info" icon={<Icon icon={Info} />} title="Info">
          Using demo answers because the assistant is unavailable.
        </Notice>
        <Notice variant="warning" icon={<Icon icon={CircleHelp} />} title="Needs attention">
          One item is not in the demo catalogue.
        </Notice>
        <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="Error">
          A valid route cannot be generated.
        </Notice>
        <Notice variant="success" icon={<Icon icon={CircleCheck} />} title="Success">
          Store visit complete.
        </Notice>
      </Section>

      <Section title="Layout primitives">
        <Eyebrow>Plain eyebrow</Eyebrow>
        <Eyebrow variant="chip">Chip eyebrow</Eyebrow>
        <p className="h2">
          A headline with a <Highlight>key phrase</Highlight>
        </p>
        <Divider />
        <BrandMark />
        <BrandMark size="footer" />
      </Section>
    </Stack>
  );
}

export function Gallery() {
  return (
    <PageFrame>
      <Main>
        <Stack size="sm">
          <Eyebrow variant="chip">Component gallery</Eyebrow>
          <h1 className="h1">MallWisp components</h1>
          <p className="lede">
            Every shared component in every state, on a light surface and on midnight. Not part of the app.
          </p>
        </Stack>

        <section id="headers" aria-label="Headers">
          <Stack size="lg">
            <h2 className="h2">Headers</h2>
            <div id="header-light-0">
              <Header variant="light" step={0} />
            </div>
            <div id="header-light-3">
              <Header variant="light" step={3} />
            </div>
            <div id="header-night-3">
              <Header variant="night" step={3} />
            </div>
            <div id="header-night-1">
              <Header variant="night" step={1} stepHref={() => '#done'} />
            </div>
          </Stack>
        </section>

        <section id="light" aria-label="Light surface">
          <Stack size="lg">
            <h2 className="h2">Light surface</h2>
            <Components zone="light" />
          </Stack>
        </section>

        <section id="night" aria-label="Midnight surface">
          <NightScope>
            <Stack size="lg">
              <h2 className="h2">Midnight surface</h2>
              <Components zone="night" />
            </Stack>
          </NightScope>
        </section>

        <section id="footer" aria-label="Footer">
          <Stack size="lg">
            <h2 className="h2">Footer</h2>
            <Footer />
          </Stack>
        </section>
      </Main>
    </PageFrame>
  );
}
