import { useEffect, useRef, useState } from 'react';
import { Badge } from '../../ui/Badge/Badge';
import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Field } from '../../ui/Field/Field';
import { Input } from '../../ui/Field/Input';
import { Icon } from '../../ui/Icon/Icon';
import { CircleHelp, TriangleAlert } from '../../ui/icons';
import { Notice } from '../../ui/Notice/Notice';
import { Row } from '../../ui/layout/Row';
import { Stack } from '../../ui/layout/Stack';
import { Loader } from '../../ui/Loader/Loader';
import { MAX_CLARIFICATION_ROUNDS } from './assistant-controller';
import type { ActiveQuestion } from './assistant-controller';
import { failureMessage } from './assistant-service';
import type { AssistantFailure } from './assistant-service';

interface ClarificationCardProps {
  question: ActiveQuestion;
  busy: boolean;
  failure: AssistantFailure | undefined;
  onAnswer: (text: string) => void;
  onSkip: () => void;
}

/** One targeted question about one item. Answers are free text because the assistant returns question text only. */
export function ClarificationCard({ question, busy, failure, onAnswer, onSkip }: ClarificationCardProps) {
  const [answer, setAnswer] = useState('');
  const headingRef = useRef<HTMLParagraphElement>(null);
  const label = `Question ${String(question.round)} of ${String(MAX_CLARIFICATION_ROUNDS)}`;

  // A new question starts with an empty box, so the shopper can see the screen moved on.
  useEffect(() => {
    setAnswer('');
  }, [question.itemId, question.round]);

  // Move focus to the question when it appears, so keyboard and screen reader users notice it.
  useEffect(() => {
    headingRef.current?.focus();
  }, [question.itemId, question.round]);

  const canSend = answer.trim() !== '' && !busy;

  return (
    <Card variant="paper">
      <Stack size="sm">
        <Row>
          <Badge variant="accent">
            <Icon icon={CircleHelp} />
            {label} · {question.itemName}
          </Badge>
        </Row>
        <p className="title" tabIndex={-1} ref={headingRef}>
          {question.text}
        </p>
        <Field label="Your answer" htmlFor="clarification-answer">
          <Input
            value={answer}
            maxLength={300}
            autoComplete="off"
            disabled={busy}
            onChange={(event) => {
              setAnswer(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && canSend) onAnswer(answer);
            }}
          />
        </Field>
        {failure !== undefined ? (
            <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="That answer didn't go through">
              {`${failureMessage(failure)} You can also skip this question.`}
            </Notice>
        ) : null}
        <Row>
          <Button
            variant="primary"
            disabled={!canSend}
            onClick={() => {
              onAnswer(answer);
            }}
          >
            Answer and continue
          </Button>
          <Button variant="ghost" disabled={busy} onClick={onSkip}>
            Skip question
          </Button>
          {busy ? <Loader label="Working" /> : null}
        </Row>
      </Stack>
    </Card>
  );
}
