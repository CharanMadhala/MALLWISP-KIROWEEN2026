import { BIX_MANIFEST, type BixPose, type BixPoseEntry } from '../../assets/bix/manifest';

/** Sprite URLs by file name, resolved by Vite so only files that are used end up in the build. */
const SPRITE_MODULES = import.meta.glob<string>('../../assets/bix/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

export const SPRITE_URLS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(SPRITE_MODULES).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]),
);

/** Smallest exported width that is at least `size`, else the largest. Poses differ in aspect, so this is a safe upper bound. */
export function pickFile(entry: BixPoseEntry, size: number): string | undefined {
  const sorted = [...entry.files].sort((a, b) => a.width - b.width);
  return (sorted.find((f) => f.width >= size) ?? sorted[sorted.length - 1])?.file;
}

export interface BixSpriteAsset {
  url: string;
  alt: string;
}

/**
 * The file URL and alt text for a pose on a surface, or undefined when the owner has not approved that pose there.
 * One approval rule shared by the DOM sprite and the map layers (no second copy of it).
 */
export function resolveBixSpriteAsset(
  pose: BixPose,
  surface: 'light' | 'night',
  size: number,
  manifest: readonly BixPoseEntry[] = BIX_MANIFEST,
  urls: Readonly<Record<string, string>> = SPRITE_URLS,
): BixSpriteAsset | undefined {
  const entry = manifest.find((e) => e.pose === pose);
  if (entry === undefined || !(surface === 'night' ? entry.nightApproved : entry.approved)) return undefined;
  const file = pickFile(entry, size);
  const url = file === undefined ? undefined : urls[file];
  return url === undefined ? undefined : { url, alt: entry.alt };
}
