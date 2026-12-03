import { describe, expect, it } from 'vitest';
import { render } from '../../ui/render';
import { PhotoCredit, ProductPhoto } from './ProductPhoto';
import { parsePhotoManifest, photoCredit, safeUrl } from './product-photos';
import type { ProductPhotoEntry } from './product-photos';

const entry: ProductPhotoEntry = {
  file: 'PR-SHOE-0001.webp',
  openverseId: 'abc',
  title: 'Running shoe',
  sourceUrl: 'https://www.flickr.com/photos/x/1',
  creator: 'Jane',
  creatorUrl: 'https://www.flickr.com/photos/x',
  license: 'by',
  licenseVersion: '2.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  query: 'black running shoes',
  approved: true,
};

describe('product photos', () => {
  it('keeps only approved entries whose file matches the product id', () => {
    const parsed = parsePhotoManifest({
      'PR-SHOE-0001': entry,
      'PR-SHOE-0002': { ...entry, file: 'PR-SHOE-0002.webp', approved: false },
      'PR-SHOE-0003': { ...entry, file: 'PR-SHOE-0009.webp' },
    });
    expect(Object.keys(parsed)).toEqual(['PR-SHOE-0001']);
  });

  it('gives no photos for a malformed manifest or a disallowed licence', () => {
    expect(parsePhotoManifest('nope')).toEqual({});
    expect(parsePhotoManifest({ 'PR-SHOE-0001': { ...entry, license: 'by-sa' } })).toEqual({});
  });

  it('credits CC BY photos and notes public-domain ones', () => {
    expect(photoCredit(entry)).toBe('"Running shoe" by Jane, CC BY 2.0');
    expect(photoCredit({ ...entry, license: 'cc0' })).toBe('Public domain photo');
  });

  it('renders only http(s) links', () => {
    expect(safeUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeUrl('https://example.org')).toBe('https://example.org');
    const html = render(<PhotoCredit photo={{ ...entry, sourceUrl: 'javascript:alert(1)' }} />);
    expect(html).not.toContain('javascript:');
  });

  it('shows the photo, or the placeholder when there is none', () => {
    expect(render(<ProductPhoto photo={entry} brand="Nike" />)).toMatch(/<img[^>]*src="[^"]*products\/PR-SHOE-0001\.webp"[^>]*alt=""/);
    expect(render(<ProductPhoto photo={undefined} brand="Nike" />)).toContain('Picture');
  });
});
