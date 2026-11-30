import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';
import './ui/fonts.css';
import './ui/tokens.css';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Cannot start MallWisp: the #root element is missing from index.html.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
