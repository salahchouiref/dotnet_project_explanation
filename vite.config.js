import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base './': the site works in any folder, also on GitHub Pages
export default defineConfig({ base: './', plugins: [react()] });
