import { defineConfig } from 'vite';
// assets/ se sirve tal cual en la raíz: /manifest.json, /campo/..., /catalogo/sonidos/...
// dos páginas: el juego (index.html) y la muestra de arte y sonido (muestra.html)
export default defineConfig({
  publicDir: '../../assets',
  build: { target: 'es2022', rollupOptions: { input: { index: 'index.html', muestra: 'muestra.html' } } },
});
