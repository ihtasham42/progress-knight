import { createRoot } from 'react-dom/client';
import { App } from './ui/App.tsx';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Progress Knight could not find the root element.');
createRoot(root).render(<App />);
