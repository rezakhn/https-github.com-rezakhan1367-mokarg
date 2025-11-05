import React from 'react';
import { createRoot } from 'react-dom/client';
// Fix: Correctly reference the App component file by removing the extension.
import App from './App';

const root = createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);