import { defineConfig } from 'vite';

export default defineConfig({
  // Endereço fixo: se a porta estiver ocupada, é melhor avisar do que trocar em silêncio.
  server: { port: 5173, strictPort: true },
  // O Three.js sozinho passa de 500 kB; a meta do GDD é 15 MB na primeira tela.
  build: { target: 'es2023', chunkSizeWarningLimit: 1000 },
});
