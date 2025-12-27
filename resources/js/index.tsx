import './bootstrap';
import '../css/app.css'; // Đảm bảo Tailwind v4 được load

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App'; // Trỏ đúng vào file App.tsx vừa copy sang

const rootElement = document.getElementById('root'); // ID này phải khớp với Blade

if (rootElement) {
    ReactDOM.createRoot(rootElement).render(
        <React.StrictMode>
            <App />
        </React.StrictMode>
    );
}
