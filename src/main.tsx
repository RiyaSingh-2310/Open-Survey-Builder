
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import ErrorBoundary from './components/ErrorBoundary'
import './index.css'
import { initializePopupBlocker } from './utils/popupBlocker'
import './setupDebug'
import { installPopupLabelGuard } from './lib/popup-label-guard'

// Initialize popup blocker as early as possible
initializePopupBlocker();
installPopupLabelGuard();

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary name="application">
    <App />
  </ErrorBoundary>,
);
