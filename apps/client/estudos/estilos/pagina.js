// Página de comparação (descartável).
const TEXTOS = {
  1: ['Miniatura', 'Cabeça grande, olhos expressivos, cores vivas e contorno escuro. Leve e simpático.', 'Personagens fáceis de achar no meio da horda. É o mais rápido de produzir.', 'A roupa aparece pouco, porque o corpo é pequeno. O clima fica menos sério.'],
  2: ['Anime', 'Corpo ágil, cabelo e cachecol ao vento, luz de fim de tarde e golpes exagerados.', 'Cada peça de roupa aparece bem, e a animação chama atenção. Combina com isekai.', 'Pede mais trabalho por personagem do que o 1.'],
  3: ['Sombrio', 'Proporções reais, armadura gasta, rosto escondido e luz de lampião.', 'Clima pesado, bom para o Ermo e para perder o que se veste.', 'Com a tela escura e cheia, é o mais difícil de enxergar. Precisa de mais cuidado com a luz.'],
};
const guia = await (await fetch('./arte/guia.json')).json();
const abrir = (arq) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = `./arte/${arq}.png`; });
const DUR = { golpe1: [80, 90, 36, 36, 50, 80, 90], golpe2: [60, 70, 110, 36, 40, 130, 120, 90] };
const soma = (l) => l.reduce((a, b) => a + b, 0) / 1000;
const cenas = [];

for (const n of [1, 2, 3]) {
  const g = guia[n], [nome, ideia, bom, custo] = TEXTOS[n];
  const [heroi, rato, fundo, frente] = await Promise.all(['heroi', 'rato', 'fundo', 'frente'].map((a) => abrir(a + n)));
  const s = document.createElement('section');
  s.innerHTML = `<h2>${n}. ${nome}</h2><p>${ideia}</p><canvas class="cena" role="img" aria-label="Cena animada no estilo ${nome}: o herói corre, derruba três ratos e segue"></canvas>
    <div class="perto"><figure><canvas></canvas><figcaption>Oito direções</figcaption></figure><figure><canvas></canvas><figcaption>Parado, ampliado</figcaption></figure><figure><canvas></canvas><figcaption>Rato, ampliado</figcaption></figure></div>
    <dl><dt>Bom</dt><dd>${bom}</dd><dt>Custo</dt><dd>${custo}</dd></dl>`;
  document.querySelector('main').append(s);
  const [cena, volta, parado, bicho] = s.querySelectorAll('canvas');
  const branco = clarear(heroi), brancoRato = clarear(rato);
  cenas.push(criarCena(g, cena, { heroi, rato, brancoRato, branco, fundo, frente }, n), criarPerto(g, n, volta, parado, bicho, { heroi, rato }));
}
function clarear(img) { const c = new OffscreenCanvas(img.width, img.height), p = c.getContext('2d'); p.drawImage(img, 0, 0); p.globalCompositeOperation = 'source-in'; p.fillStyle = '#fff'; p.fillRect(0, 0, c.width, c.height); return c; }
function quadro(p, img, f, q, x, y) { p.drawImage(img, (q % f.col) * f.L, Math.floor(q / f.col) * f.A, f.L, f.A, Math.round(x) - f.ax, Math.round(y) - f.ay, f.L, f.A); }
function noTempo(lista, t) { let i = 0; t *= 1000; while (i < lista.length - 1 && t >= lista[i]) t -= lista[i++]; return i; }

function criarCena(g, tela, im, n) {
  tela.width = g.L; tela.height = g.A;
  const p = tela.getContext('2d'), S = g.S, chao = (u, w = 0) => [g.cx + u * S, g.cy + (w * S) / 2];
  const T1 = 1.45, T2 = T1 + soma(DUR.golpe1) - 0.06, T3 = 3.75, FIM = 6.7;
  const A1 = T1 + 0.18, A2 = T2 + 0.25, A3 = T3 + 0.18;
  // Cada rato chega na distância da espada na hora do golpe
  const ratos = [[A1, 1.05, 0, 0], [A2, 1.25, 0.12, 1], [A3, 1.1, -0.1, 0]].map(([hora, u, w, pula]) => ({ hora, u, w, pula }));
  let t = 0, parada = 0, tremor = 0, faiscas = [], poeira = 0;
  const cores = n === 3 ? ['#e6efe6', '#7d322d', '#541d22'] : ['#ffffff', '#ffe08a', '#7ff0de'];
  const ambiente = Array.from({ length: n === 1 ? 10 : 26 }, () => ({ x: Math.random() * g.L, y: Math.random() * g.A, v: 3 + Math.random() * 7, f: Math.random() * 6 }));
  const solta = (u, w, h, quantas, forca, tons, peso = 9) => { for (let i = 0; i < quantas; i++) { const a = Math.random() * 6.28; faiscas.push({ u, w, h, vu: Math.cos(a) * forca * Math.random() + forca * 0.5, vw: Math.sin(a) * forca * Math.random(), vh: Math.random() * forca * 0.9, r: 0.25 + Math.random() * 0.35, c: tons[i % tons.length], peso }); } };
  function heroiEm(t) {
    if (t < T1) return [Math.min(0, (t - T1) * 4.4), 'correr', Math.floor((t / 0.5) * 10) % 10];
    if (t < T2) return [0, 'golpe1', noTempo(DUR.golpe1, t - T1)];
    if (t < T2 + soma(DUR.golpe2)) return [0, 'golpe2', noTempo(DUR.golpe2, t - T2)];
    if (t < T3) return [0, 'parado', Math.floor((t / 1.1) * 8) % 8];
    if (t < T3 + soma(DUR.golpe1)) return [0, 'golpe1', noTempo(DUR.golpe1, t - T3)];
    if (t < 4.95) return [0, 'parado', Math.floor((t / 1.1) * 8) % 8];
    return [(t - 4.95) * 4.4, 'correr', Math.floor((t / 0.5) * 10) % 10];
  }
  return (dt) => {
    const antes = t;
    if (parada > 0) parada -= dt; else t += dt;
    if (t > FIM) { t = 0; faiscas = []; }
    for (const r of ratos) if (antes < r.hora && t >= r.hora) { parada = 0.07; tremor = n === 3 ? 2.5 : 2; solta(r.u, r.w, 0.35, 22, 4.5, cores); }
    for (const r of ratos) { const c = r.hora + 0.55; if (antes < c && t >= c) solta(r.u + 1.9, r.w, 0.15, 16, 1.6, n === 3 ? ['#2b2e24', '#4d4a35'] : ['#fff3d8', '#d9cbb0'], -1); }
    tremor *= Math.exp(-9 * dt);
    const [hu, anim, q] = heroiEm(t);
    if (anim === 'correr' && (poeira += dt) > 0.12) { poeira = 0; solta(hu - 0.2, 0.05, 0.03, 3, 0.8, n === 3 ? ['#4a3d33'] : ['#f3dcb0', '#d9b98a'], 1); }
    p.setTransform(1, 0, 0, 1, Math.round((Math.random() - 0.5) * tremor * 2), Math.round((Math.random() - 0.5) * tremor));
    p.drawImage(im.fundo, 0, 0);
    const itens = [];
    const sombra = (u, w, r) => { const [x, y] = chao(u, w); p.fillStyle = n === 3 ? 'rgb(4 4 10 / .5)' : 'rgb(30 24 62 / .34)'; for (let j = -Math.ceil(r / 2); j <= r / 2; j++) { const m = Math.sqrt(Math.max(0, 1 - (j / (r / 2)) ** 2)) * r; p.fillRect(Math.round(x - m), Math.round(y + j), Math.round(m * 2), 1); } };
    for (const r of ratos) {
      let u, h = 0, qd, img = im.rato; const falta = r.hora - t;
      if (falta > 0) {
        if (falta > 2) continue;
        u = r.u + falta * 4.6; qd = g.anim.rato[0] + (Math.floor(t * 17) % 8);
        if (r.pula && falta < 0.34) { h = Math.sin((1 - falta / 0.34) * 2.1) * 0.75; qd = g.anim.pulo[0] + (falta < 0.16 ? 1 : 0); }
      } else {
        const d = -falta; if (d > 0.55) continue;
        u = r.u + d * 3.5; h = Math.max(0, (r.pula ? 0.5 : 0.1) + d * 5 - d * d * 10); qd = g.anim.ferido[0] + (d > 0.25 ? 1 : 0); if (d < 0.05) img = im.brancoRato;
      }
      const [x, y] = chao(u, r.w); sombra(u, r.w, S * 0.38);
      itens.push([y, () => quadro(p, img, g.rato, qd, x, y - h * S * 0.866)]);
    }
    const [hx, hy] = chao(hu); sombra(hu, 0, S * 0.36);
    itens.push([hy + 0.5, () => quadro(p, im.heroi, g.heroi, g.anim[anim][0] + q, hx, hy)]);
    itens.sort((a, b) => a[0] - b[0]).forEach((i) => i[1]());
    faiscas = faiscas.filter((f) => (f.r -= dt) > 0);
    for (const f of faiscas) { f.u += f.vu * dt; f.w += f.vw * dt; f.vh -= f.peso * dt; f.h = Math.max(0, f.h + f.vh * dt); const [x, y] = chao(f.u, f.w), k = f.r > 0.2 ? 2 : 1; p.fillStyle = f.c; p.fillRect(Math.round(x), Math.round(y - f.h * S * 0.866), k, k); }
    p.fillStyle = n === 3 ? '#c98a4a' : n === 2 ? '#ffe9b0' : '#ffffff';
    for (const a of ambiente) { a.x += a.v * dt; a.y -= a.v * 0.4 * dt; a.f += dt; if (a.x > g.L) a.x = 0; if (a.y < 0) a.y = g.A; if (Math.sin(a.f * 2) > 0) p.fillRect(Math.round(a.x), Math.round(a.y + Math.sin(a.f) * 3), 1, 1); }
    p.drawImage(im.frente, 0, 0);
  };
}
function criarPerto(g, n, volta, parado, bicho, im) {
  const L = n === 1 ? 82 : 122, A = n === 1 ? 74 : 110, z = 0.62;
  volta.width = L; volta.height = A; parado.width = Math.round(L * z); parado.height = Math.round(A * z); bicho.width = Math.round(L * z); bicho.height = Math.round(A * z);
  const [a, b, c] = [volta, parado, bicho].map((t) => t.getContext('2d')); let t = 0;
  const base = Math.round(A * 0.80);
  return (dt) => {
    t += dt; for (const [p, k] of [[a, volta], [b, parado], [c, bicho]]) p.clearRect(0, 0, k.width, k.height);
    quadro(a, im.heroi, g.heroi, g.anim[`volta${Math.floor(t / 1.0) % 8}`][0] + (Math.floor(t * 16) % 8), L / 2, base);
    quadro(b, im.heroi, g.heroi, g.anim.frente[0] + (Math.floor(t * 7) % 8), parado.width / 2, parado.height * 0.86);
    quadro(c, im.rato, g.rato, g.anim.rato[0] + (Math.floor(t * 12) % 8), bicho.width / 2, bicho.height * 0.72);
  };
}
let antes = performance.now(), solto = true;
// Para eu conferir um instante exato
window.estudo = { parar: () => (solto = false), seguir: () => { solto = true; antes = performance.now(); }, avancar: (s) => { for (let i = 0; i < s * 120; i++) for (const c of cenas) c(1 / 120); } };
(function girar(agora) { const dt = Math.min(0.05, (agora - antes) / 1000); antes = agora; if (solto) for (const c of cenas) c(Math.max(0, dt)); requestAnimationFrame(girar); })(performance.now());
