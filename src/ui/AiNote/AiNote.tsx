import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { TriangleAlert } from '../icons';
import { Stack } from '../layout/Stack';
import { Sheet } from '../Sheet/Sheet';
import styles from './AiNote.module.css';

export interface AiNoteProps {
  /** One or two sentences shown in the note, before "More details". */
  children: ReactNode;
  /** Title of the details sheet, also its accessible name. */
  detailsTitle: string;
  /** The body of the details sheet. */
  details: ReactNode;
}

/** S12: a small warning that the demo AI is limited, with a "More details" sheet. Used on Describe and Start point. */
export function AiNote({ children, detailsTitle, details }: AiNoteProps): ReactNode {
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
  };
  return (
    <>
      <div className={styles.aiNote}>
        <Icon icon={TriangleAlert} />
        <span>
          {children}{' '}
          <button
            type="button"
            className={styles.linkButton}
            onClick={() => {
              setOpen(true);
            }}
          >
            More details
          </button>
        </span>
      </div>
      <Sheet open={open} label={detailsTitle} onClose={close}>
        <Stack size="sm">
          <h2 className="title">{detailsTitle}</h2>
          {details}
          <div>
            <Button variant="primary" onClick={close}>
              Got it
            </Button>
          </div>
        </Stack>
      </Sheet>
    </>
  );
}
