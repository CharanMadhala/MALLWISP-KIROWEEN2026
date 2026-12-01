import { useState } from 'react';
import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router';
import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore } from '../../app/session-store';
import { DEMO_PROMPT } from '../../domain/shopping/demo';
import { BixSprite } from '../../ui/BixSprite/BixSprite';
import { Bubble } from '../../ui/Bubble/Bubble';
import { Button } from '../../ui/Button/Button';
import { cx } from '../../ui/cx';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowRight, MessageSquareText, Moon, Route, Sparkles, Store, TriangleAlert } from '../../ui/icons';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { Grid } from '../../ui/layout/Grid';
import { Highlight } from '../../ui/layout/Highlight';
import { NightScope } from '../../ui/layout/NightScope';
import { Notice } from '../../ui/Notice/Notice';
import { Tile } from '../../ui/Tile/Tile';
import styles from './WelcomeScreen.module.css';

const STARS: readonly { top: string; left: string }[] = [
  { top: '14%', left: '12%' },
  { top: '30%', left: '38%' },
  { top: '10%', left: '58%' },
  { top: '46%', left: '72%' },
  { top: '24%', left: '88%' },
  { top: '58%', left: '22%' },
];

function Bat({ className, style }: { className: string | undefined; style: CSSProperties }) {
  return (
    <svg className={className} style={style} width="28" height="16" viewBox="0 0 28 16" aria-hidden="true" focusable="false">
      <path d="M14 15 L11 9 L8 11 L5 5 L0 1 C4 0 8 2 11 5 L14 3 L17 5 C20 2 24 0 28 1 L23 5 L20 11 L17 9 Z" fill="currentColor" />
    </svg>
  );
}

/** Decorative moonlit backdrop made of simple original shapes (costume art comes in Final Mode, F-02). */
function Backdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <span className={styles.moon} />
      {STARS.map((star) => (
        <span key={`${star.top}-${star.left}`} className={styles.star} style={star} />
      ))}
      <Bat className={styles.bat} style={{ position: 'absolute', top: '38%', left: '10%' }} />
      <Bat className={cx(styles.bat, styles.bat2)} style={{ position: 'absolute', top: '60%', left: '58%' }} />
      <span className={styles.slab} style={{ left: '4%', width: '34%' }} />
      <span className={styles.slab} style={{ left: '30%', width: '40%', bottom: '14px' }} />
      <span className={styles.slab} style={{ left: '62%', width: '34%', bottom: '28px' }} />
    </div>
  );
}

/** Screen 1: introduces MallWisp and starts the journey. Works with no AI and no network. */
export function WelcomeScreen() {
  const navigate = useNavigate();
  const [picturesFailed, setPicturesFailed] = useState(false);

  function begin(withDemo: boolean) {
    const session = sessionStore.getState();
    if (withDemo) session.setDraft(DEMO_PROMPT);
    session.completeStep('welcome');
    navigateWithoutPause(() => void navigate('/assistant'));
  }

  return (
    <>
      <section aria-labelledby="welcome-title">
        <NightScope className={styles.panel}>
          <div className={styles.hero}>
            <div className={styles.copy}>
              <Eyebrow variant="chip" icon={<Icon icon={Moon} />}>
                Hollow Moon Mall · demo
              </Eyebrow>
              <h1 className="display" id="welcome-title" tabIndex={-1}>
                Your personal mall guide, from <Highlight>shopping list</Highlight> to store-by-store directions.
              </h1>
              <p className="lede">
                Tell Bix what you need. MallWisp finds matching products across the mall, plans the shortest route
                across floors and guides you checkpoint by checkpoint.
              </p>
              <div className={styles.actions}>
                <Button
                  variant="primary"
                  size="lg"
                  trailingIcon={<Icon icon={ArrowRight} />}
                  onClick={() => {
                    begin(false);
                  }}
                >
                  Start shopping
                </Button>
                <Button
                  size="lg"
                  leadingIcon={<Icon icon={Sparkles} />}
                  onClick={() => {
                    begin(true);
                  }}
                >
                  Try demo shopping list
                </Button>
              </div>
              <p className="body-sm">Works best on your phone. No account needed.</p>
            </div>
            <div className={styles.art}>
              <Bubble>Hi, I&apos;m Bix! Let&apos;s plan your shopping.</Bubble>
              <BixSprite
                pose="friendly-wave"
                size={220}
                surface="night"
                onError={() => {
                  setPicturesFailed(true);
                }}
              />
              {picturesFailed ? (
                <Notice variant="warning" icon={<Icon icon={TriangleAlert} />} title="Some pictures did not load">
                  You can still start shopping; everything works without them.
                </Notice>
              ) : (
                <Backdrop />
              )}
            </div>
          </div>
        </NightScope>
      </section>
      <section aria-labelledby="how-title" className={styles.how}>
        <h2 className="h2" id="how-title">
          How it works
        </h2>
        <Grid columns={3}>
          <Tile
            label="Step 1"
            icon={<Icon icon={MessageSquareText} />}
            value="Tell Bix your list"
            valueSize="welcome"
            caption="Type it naturally, add items by hand or use the demo list."
          />
          <Tile
            label="Step 2"
            icon={<Icon icon={Store} />}
            value="Compare and choose"
            valueSize="welcome"
            caption="See matching products and decide which stores to visit."
            variant="accent"
          />
          <Tile
            label="Step 3"
            icon={<Icon icon={Route} />}
            value="Follow Bix"
            valueSize="welcome"
            caption="A planned route across floors, one checkpoint at a time."
          />
        </Grid>
      </section>
    </>
  );
}
