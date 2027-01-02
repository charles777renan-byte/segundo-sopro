import { defineConfig, type Plugin } from 'vite';

/** As cinco telas usam um boneco só, o da espada: todas as camadas juntas têm 35 MB. */
const soOGuardiao = (): Plugin => ({
  name: 'so-o-guardiao',
  enforce: 'pre',
  transform(codigo, id) {
    if (!id.endsWith('/boneco/index.ts')) return undefined;
    const novo = codigo
      .replace("'../arte/boneco/*/*.bin'", "'../arte/boneco/espada/{barba*,cabelo*,kharu*,corpo,orelhasHumanas,espadaLonga1,guardiaoPeito1*,guardiaoBotas1,cachecol}.bin'")
      .replace("new Worker(new URL('./trabalhador.ts', import.meta.url), { type: 'module' })", 'undefined as unknown as Worker');
    if (!novo.includes('guardiaoPeito1') || novo.includes('new Worker')) throw new Error('boneco/index.ts mudou: acerte vite.poderes.config.ts');
    return novo;
  },
});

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

/** A arena dos poderes, a bancada de efeitos (`--mode efeitos`) ou a amostra das cinco telas (`--mode telas`). */
export default defineConfig(({ mode }) => {
  const pagina = mode === 'telas' || mode === 'efeitos' ? mode : 'poderes';
  return {
    plugins: [...(pagina === 'telas' ? [soOGuardiao()] : []), umArquivoSo()],
    build: {
      target: 'es2023',
      outDir: `dist-${pagina}`,
      assetsInlineLimit: () => true,
      modulePreload: false,
      chunkSizeWarningLimit: 30000,
      rollupOptions: { input: `${pagina}.html` },
    },
  };
});
