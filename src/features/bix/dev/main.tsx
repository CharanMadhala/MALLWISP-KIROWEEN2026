import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '../../../ui/fonts.css';
import '../../../ui/tokens.css';
import { BixDemo } from './BixDemo';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Cannot start the Bix demo page: the #root element is missing from bix-companion.html.');
}

createRoot(rootElement).render(
  <StrictMode>
    <BixDemo />
  </StrictMode>,
);
