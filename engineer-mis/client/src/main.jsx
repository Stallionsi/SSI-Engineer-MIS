import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <App />
          <Toaster
            position="top-right"
            toastOptions={{
              className: '',
              style: {
                background: 'var(--th-card)',
                color:      'var(--th-fg)',
                border:     '1px solid var(--th-border)',
                borderRadius: '10px',
                fontSize:   '13px',
              },
              success: { iconTheme: { primary: '#22c55e', secondary: 'var(--th-card)' } },
              error:   { iconTheme: { primary: '#ef4444', secondary: 'var(--th-card)' } },
            }}
          />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);
