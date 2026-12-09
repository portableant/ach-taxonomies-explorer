import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@micropasts/chrono-manifest/style.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import './index.css';
import App from './App';
import { AccessibilityProvider } from './context/AccessibilityContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AccessibilityProvider>
      <App />
    </AccessibilityProvider>
  </StrictMode>
);
