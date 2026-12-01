import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '../../../../ui/fonts.css';
import '../../../../ui/tokens.css';
import { MapDemo } from './MapDemo';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Cannot start the map dev page: the #root element is missing from map.html.');
}

createRoot(rootElement).render(
  <StrictMode>
    <MapDemo />
  </StrictMode>,
);
