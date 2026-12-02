import stores from '../../../../data/mall/hollow-moon/stores.json';
import licence from '../../../assets/stickers/kenney/LICENSE-Kenney-City-Kit-Commercial-CC0.txt?raw';
import { StyledSticker } from '../../../ui/StoreSticker/StyledSticker';
import { CATEGORY_GROUPS, stickerCategory, varietyKey, storeVariety } from '../../../ui/StoreSticker/sticker-model';
import type { StickerSize, StickerStyle } from '../../../ui/StoreSticker/sticker-model';
import { SpriteSticker, KENNEY_SPRITES } from './SpriteSticker';
import styles from './StickerGallery.module.css';

interface StoreRow {
  id: string;
  name: string;
  categoryGroup: string;
}
const ALL = stores.stores as StoreRow[];
const GROUPS = Object.keys(CATEGORY_GROUPS);
const SIZES: { size: StickerSize; label: string }[] = [
  { size: 'lg', label: 'Large: store arrival header' },
  { size: 'md', label: 'Medium: route stop card, planning lane' },
  { size: 'sm', label: 'Small: 48px tall' },
];

type Option = { key: string; style?: StickerStyle; title: string; pros: string[]; cons: string[] };
const OPTIONS: Option[] = [
  {
    key: '1',
    style: 'flat',
    title: 'Option 1: flat shopfront (design-system-screens.md section 5)',
    pros: ['Smallest and cheapest; readable at every size', 'Follows the written standard exactly', 'Sign shapes, awnings and plants vary per store'],
    cons: ['Looks plain next to the reference art', 'No depth, so it does not match the 3D map angle', 'Same window for every category'],
  },
  {
    key: '2',
    style: 'iso',
    title: 'Option 2: isometric mini-shopfront in the map look',
    pros: ['Same 2:1 angle, white walls and terracotta floor as the 3D map', 'Reads as "the same world" as the navigation screen', 'Light and quick to draw'],
    cons: ['Little detail; stores differ mostly by sign colour', 'Name only fits on the sign at the large size', 'Less personality than a hand-drawn shopfront'],
  },
  {
    key: '3',
    style: 'badge',
    title: 'Option 3: die-cut circular badge (Lucide category icon and name)',
    pros: ['Most legible at 48px; icon carries the category', 'Very small and fast; works in tight rows', 'Fits sticker-sheet styling'],
    cons: ['Not a storefront, so the "miniature shop" idea is lost', 'Every store in a category looks the same apart from tilt and trim', 'Weakest match to the owner references'],
  },
  {
    key: 'a',
    style: 'detailed',
    title: 'Option (a): detailed illustrated isometric shopfront (built in code)',
    pros: ['Closest to the reference style: shaped sign, glowing window, awning, plants', 'Per-category window display and per-store variety from a hash of the store id', 'Pure SVG in code: no assets, no dependency, themeable, a few KB'],
    cons: ['Largest component; names move to a label chip below the large size', 'Fine detail is lost at 48px (shape and colour still read)', 'Hand-tuned art: new categories need a new window display'],
  },
];

function Cell({ option, store, size }: { option: Option; store: StoreRow; size: StickerSize }) {
  const props = { storeId: store.id, name: store.name, group: store.categoryGroup, size };
  return option.style === undefined ? <SpriteSticker {...props} /> : <StyledSticker {...props} style={option.style} />;
}

function Grid({ option }: { option: Option }) {
  return (
    <div className={styles.grid} role="table" aria-label={option.title}>
      {GROUPS.map((group) => {
        const store = ALL.find((s) => s.categoryGroup === group);
        if (store === undefined) return null;
        return (
          <div className={styles.row} role="row" key={group} data-group={group}>
            <div className={styles.rowLabel} role="rowheader">
              <strong>{stickerCategory(group).label}</strong>
              <span>{store.name}</span>
              <code>{store.id}</code>
            </div>
            {SIZES.map(({ size, label }) => (
              <div className={styles.cell} role="cell" key={size} data-size={size} title={label}>
                <Cell option={option} store={store} size={size} />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function ProsCons({ pros, cons }: { pros: string[]; cons: string[] }) {
  return (
    <div className={styles.procon}>
      <div>
        <h3>Pros</h3>
        <ul>{pros.map((p) => <li key={p}>{p}</li>)}</ul>
      </div>
      <div>
        <h3>Cons</h3>
        <ul>{cons.map((c) => <li key={c}>{c}</li>)}</ul>
      </div>
    </div>
  );
}

export function StickerGallery() {
  const distinct = new Set(ALL.map((s) => varietyKey(storeVariety(s.id)))).size;
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Storefront sticker options (roadmap F-03)</h1>
      <p className={styles.lede}>
        Real store names from <code>stores.json</code>, one store per category group, at the three sizes. Prototype data, not affiliated with any real mall or brand. Nothing here is chosen yet.
      </p>
      <nav aria-label="Options" className={styles.nav}>
        {[...OPTIONS.map((o) => o.key), 'b', 'c'].map((k) => (
          <a key={k} href={`#opt-${k}`}>{k}</a>
        ))}
      </nav>
      <div className={styles.sizesHead} aria-hidden="true">
        <span />
        {SIZES.map((s) => <span key={s.size}>{s.label}</span>)}
      </div>

      {OPTIONS.map((option) => (
        <section key={option.key} id={`opt-${option.key}`} className={styles.section} data-option={option.key}>
          <h2>{option.title}</h2>
          <ProsCons pros={option.pros} cons={option.cons} />
          <Grid option={option} />
          {option.key === 'a' && (
            <>
              <h3>Variety check: all {ALL.length} stores at medium size ({distinct} distinct looks from the store id hash)</h3>
              <div className={styles.wall} data-testid="variety-wall">
                {ALL.map((s) => (
                  <div key={s.id} className={styles.wallItem}><StyledSticker storeId={s.id} name={s.name} group={s.categoryGroup} size="md" style="detailed" /></div>
                ))}
              </div>
            </>
          )}
        </section>
      ))}

      <section id="opt-b" className={styles.section} data-option="b">
        <h2>Option (b): free CC0 3D asset pack rendered as sprites (Kenney City Kit Commercial)</h2>
        <ProsCons
          pros={['Real CC0 licence (licence text in this repository), no rights question', 'Rendered offline with the repo three.js at the map angle: nothing loads at run time', 'Consistent look at any size']}
          cons={['The kit has generic office and apartment blocks, not shopfronts: no sign, window display or awning, so a store name and category come only from our chip', 'Greys and blues clash with the Plinth palette and the Halloween mood', 'Only five sprites rendered here; a real set needs a shop kit or a custom model']}
        />
        <p className={styles.note}>
          Downloaded with a browser User-Agent and a Referer header; the licence file says CC0 (Creative Commons Zero). {KENNEY_SPRITES.length} sprites rendered with <code>scripts/kenney-sprites/render.mjs</code>. Category shown by the Lucide icon in the chip and the coloured plinth.
        </p>
        <div className={styles.sprites}>
          {KENNEY_SPRITES.map((s) => <figure key={s.file}><img src={s.url} alt="" width={96} height={96} /><figcaption>{s.file}</figcaption></figure>)}
        </div>
        <Grid option={{ key: 'b', title: 'Option b grid', pros: [], cons: [] }} />
        <details>
          <summary>Licence text (CC0)</summary>
          <pre className={styles.licence}>{licence}</pre>
        </details>
      </section>

      <section id="opt-c" className={styles.section} data-option="c">
        <h2>Option (c): AI-generated illustrations</h2>
        <ProsCons
          pros={['Can match the owner reference art most closely', 'One style across all stores if prompted together']}
          cons={['Needs owner-supplied images; rights to check (terms of the generator, likeness of real brands)', '66 stores means 66 images, or a few reused ones', 'Raster files: heavier than SVG, text baked in or added later']}
        />
        <div className={styles.slots}>
          {SIZES.map(({ size, label }) => (
            <div key={size} className={styles.slot} data-size={size} data-empty="true">
              <strong>Empty slot</strong>
              <span>needs owner-supplied images; rights to check</span>
              <small>{label}</small>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
