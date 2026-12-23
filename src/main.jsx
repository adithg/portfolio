import React from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';
import './index.css'; // before App so section styles can override the base
import App from './App.jsx';

const root = document.getElementById('root');
const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
// the production build ships prerendered HTML (scripts/prerender.mjs); dev starts empty
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
