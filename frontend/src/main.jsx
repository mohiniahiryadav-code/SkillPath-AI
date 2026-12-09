import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { installAxiosCache } from './utils/apiCache';
import App from './App.jsx';

installAxiosCache();

createRoot(document.getElementById('root')).render(<StrictMode>
    <App />
  </StrictMode>);
