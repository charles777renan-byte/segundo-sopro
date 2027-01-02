import { defineConfig, type Plugin } from 'vite';

/** Junta tudo em um arquivo só, para abrir a página sem o servidor do jogo. */
const umArquivoSo = (): Plugin => ({
  name: 'um-arquivo-so',
  enforce: 'post',
  generateBundle(_, pacote) {
    const pagina = Object.values(pacote).find((p) => p.fileName.endsWith('.html'));
    if (pagina?.type !== 'asset') throw new Error('A página dos poderes não foi montada');
    let html = String(pagina.source);
    for (const [nome, p] of Object.entries(pacote)) {
      if (p === pagina) continue;
      const fim = nome.endsWith('.css') ? /<link[^>]*rel="stylesheet"[^>]*>/ : /<script[^>]*type="module"[^>]*><\/script>/;
      // Por função: o código tem "$&" no meio, e o replace o trocaria
      if (p.type === 'chunk') {
        const codigo = p.code.replaceAll('</script', '<\\/script');
        html = html.replace(fim, '').replace('</body>', () => `<script type="module">${codigo}</script>\n</body>`);
      } else if (nome.endsWith('.css')) html = html.replace(fim, () => `<style>${String(p.source)}</style>`);
      else throw new Error(`Sobrou um arquivo de fora: ${nome}`);
      delete pacote[nome];
    }
    pagina.source = html;
  },
});

/** `--mode efeitos` monta a bancada; sem isso, a arena dos poderes. */
export default defineConfig(({ mode }) => ({
  plugins: [umArquivoSo()],
  build: {
    target: 'es2023',
    outDir: mode === 'efeitos' ? 'dist-efeitos' : 'dist-poderes',
    assetsInlineLimit: () => true,
    modulePreload: false,
    chunkSizeWarningLimit: 30000,
    rollupOptions: { input: mode === 'efeitos' ? 'efeitos.html' : 'poderes.html' },
  },
}));
