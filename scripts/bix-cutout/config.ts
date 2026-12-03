// The Bix crop config. Boxes are source pixels. Starting values are estimates from viewing the sources;
// `npm run bix:cutout -- --measure` and the contact sheet are used to pin them (tasks.md task 4).
// Mapping note: bix.md had the file names wrong. Real content: Bix_1 flying wave, Bix_2 friendly wave, Bix_3 six-pose sheet.
import { parseConfig } from './config-schema.ts';

export const cutoutConfig = parseConfig({
  version: 1,
  originalsDir: 'raw_references/image_references/bix',
  outDir: 'src/assets/bix',
  matte: { tLow: 12, tHigh: 40 },
  poses: [
    {
      pose: 'friendly-wave',
      source: 'Bix_2.jpeg',
      edgeClean: 2,
      nightCandidate: true,
      crop: { x: 170, y: 200, w: 1010, h: 1290 },
      erase: [
        { shape: 'ellipse', x: 1094, y: 330, w: 470, h: 385 },
        // bubble outline that touches the right ear
        { shape: 'rect', x: 1140, y: 300, w: 60, h: 260 },
      ],
      // the soft grey ground shadow is colourless; the fur is purple
      neutral: { maxSpread: 22, minLuma: 110 },
      sizes: [512, 1024],
      alt: 'Bix the baby bat waving hello',
      meaning: 'Welcome, greeting',
    },
    {
      pose: 'flying-wave',
      source: 'Bix_1.jpeg',
      edgeClean: 2,
      nightCandidate: true,
      crop: { x: 50, y: 215, w: 1360, h: 1160 },
      erase: [{ shape: 'rect', x: 1060, y: 130, w: 500, h: 420 }],
      sizes: [512, 1024],
      alt: 'Bix the baby bat flying and waving',
      meaning: 'Energetic hello',
    },
    {
      pose: 'thinking',
      source: 'Bix_3.jpeg',
      holes: { maxDist: 14, minArea: 40 },
      edgeClean: 2,
      nightCandidate: true,
      crop: { x: 80, y: 15, w: 260, h: 370 },
      patches: [{ x: 174, y: 260, w: 20, h: 20 }],
      sizes: [256, 'native'],
      alt: 'Bix thinking while holding a tablet',
      meaning: 'Processing, deciding',
    },
    {
      pose: 'flying',
      source: 'Bix_3.jpeg',
      edgeClean: 2,
      nightCandidate: true,
      crop: { x: 440, y: 10, w: 555, h: 355 },
      // faint grey speckle line under the left wing in the sheet
      erase: [{ shape: 'rect', x: 565, y: 292, w: 82, h: 14 }],
      holes: { maxDist: 14, minArea: 40 },
      sizes: [256, 'native'],
      alt: 'Bix flying with wings spread',
      meaning: 'Moving, travelling',
    },
    {
      pose: 'confused',
      source: 'Bix_3.jpeg',
      crop: { x: 10, y: 395, w: 400, h: 295 },
      keep: 'all',
      sizes: [256, 'native'],
      alt: 'Bix sitting, looking confused, with a dropped tablet',
      meaning: 'Not sure',
    },
    {
      pose: 'celebrating',
      source: 'Bix_3.jpeg',
      crop: { x: 390, y: 335, w: 375, h: 350 },
      patches: [{ x: 694, y: 451, w: 22, h: 22 }],
      sizes: [256, 'native'],
      alt: 'Bix celebrating with arms raised and a tablet',
      meaning: 'Success',
    },
    {
      pose: 'pointing',
      source: 'Bix_3.jpeg',
      holes: { maxDist: 14, minArea: 40 },
      crop: { x: 105, y: 670, w: 300, h: 340 },
      sizes: [256, 'native'],
      alt: 'Bix pointing to the side',
      meaning: 'Direction',
    },
    {
      pose: 'resting',
      source: 'Bix_3.jpeg',
      crop: { x: 510, y: 585, w: 514, h: 439 },
      sizes: [256, 'native'],
      alt: 'Bix resting asleep on a tree branch',
      meaning: 'Idle, waiting',
    },
    {
      // S11 (I-18): the logo face, cropped from the approved friendly-wave render. Hand and speech bubble erased.
      pose: 'face',
      role: 'brand',
      source: 'Bix_2.jpeg',
      edgeClean: 2,
      crop: { x: 325, y: 215, w: 850, h: 750 },
      erase: [
        // the waving hand and arm left of the head
        { shape: 'rect', x: 325, y: 650, w: 160, h: 315 },
        { shape: 'ellipse', x: 380, y: 860, w: 240, h: 200 },
        // speech bubble (same shapes as friendly-wave)
        { shape: 'ellipse', x: 1094, y: 330, w: 470, h: 385 },
        { shape: 'rect', x: 1140, y: 300, w: 60, h: 260 },
      ],
      neutral: { maxSpread: 22, minLuma: 110 },
      sizes: [64, 128],
      alt: "Bix's face",
      meaning: 'Brand mark',
    },
  ],
});
