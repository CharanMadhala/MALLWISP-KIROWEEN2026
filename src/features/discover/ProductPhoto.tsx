import { useState } from 'react';
import { photoCredit, photoUrl, safeUrl } from './product-photos';
import type { ProductPhotoEntry } from './product-photos';
import styles from './DiscoverScreen.module.css';

interface ProductPhotoProps {
  photo: ProductPhotoEntry | undefined;
  /** Shown on the placeholder. */
  brand: string;
}

/**
 * The product picture (S11, I-19): an approved, openly licensed photo, or the placeholder when there is none or it
 * fails to load. Decorative, because the product name is the heading next to it.
 */
export function ProductPhoto({ photo, brand }: ProductPhotoProps) {
  const [failed, setFailed] = useState(false);
  if (photo === undefined || failed) {
    return (
      <div className={styles.picture} aria-hidden="true">
        <b>Picture</b>
        <small>{brand}</small>
      </div>
    );
  }
  return (
    <div className={`${styles.picture} ${styles.photo}`}>
      <img
        src={photoUrl(photo)}
        alt=""
        width={480}
        height={480}
        loading="lazy"
        decoding="async"
        onError={() => {
          setFailed(true);
        }}
      />
    </div>
  );
}

/** The photo credit with links, for the product details. Nothing for products without a photo. */
export function PhotoCredit({ photo }: { photo: ProductPhotoEntry | undefined }) {
  if (photo === undefined) return null;
  const source = safeUrl(photo.sourceUrl);
  const licence = safeUrl(photo.licenseUrl);
  return (
    <p className={styles.credit}>
      {source !== undefined ? (
        <a href={source} target="_blank" rel="noopener noreferrer">
          {photoCredit(photo)}
        </a>
      ) : (
        photoCredit(photo)
      )}
      {licence !== undefined && photo.license === 'by' ? (
        <>
          {' · '}
          <a href={licence} target="_blank" rel="noopener noreferrer">
            licence
          </a>
        </>
      ) : null}
    </p>
  );
}
