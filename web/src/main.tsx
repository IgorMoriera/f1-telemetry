import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { DimsProvider } from './data/dims';
import './index.css';

// iPhones only show the pressed state (`:active`) when something on the page listens for touches.
document.addEventListener('touchstart', () => {}, { passive: true });

// HashRouter keeps share links working on GitHub Pages (a static host without server-side routing).
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <DimsProvider>
        <App />
      </DimsProvider>
    </HashRouter>
  </StrictMode>,
);
