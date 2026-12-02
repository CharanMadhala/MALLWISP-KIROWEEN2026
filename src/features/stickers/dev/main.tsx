import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '../../../ui/fonts.css';
import '../../../ui/tokens.css';
import { StickerGallery } from './StickerGallery';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Cannot start the sticker options page: the #root element is missing from stickers.html.');
}

createRoot(rootElement).render(
  <StrictMode>
    <StickerGallery />
  </StrictMode>,
);
