import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AppDataProvider } from './state/AppData.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <AppDataProvider>
    <App />
  </AppDataProvider>
);
