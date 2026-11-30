import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '../ui/fonts.css';
import '../ui/tokens.css';
import { Gallery } from './Gallery';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Cannot start the gallery: the #root element is missing from gallery.html.');
}

createRoot(rootElement).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
);
