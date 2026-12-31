import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function salvar(arq, px, L, A) {
  const cru = Buffer.alloc((L * 4 + 1) * A);
  for (let y = 0; y < A; y++) Buffer.from(px.buffer, px.byteOffset + y * L * 4, L * 4).copy(cru, y * (L * 4 + 1) + 1);
  const parte = (t, d) => { const c = Buffer.concat([Buffer.from(t), d]), r = Buffer.alloc(c.length + 8); r.writeUInt32BE(d.length); c.copy(r, 4); r.writeUInt32BE(crc(c), c.length + 4); return r; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(L); ihdr.writeUInt32BE(A, 4); ihdr[8] = 8; ihdr[9] = 6;
  writeFileSync(arq, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parte('IHDR', ihdr), parte('IDAT', deflateSync(cru)), parte('IEND', Buffer.alloc(0))]));
}
/** Junta quadros em uma folha, com ampliação opcional para eu olhar de perto. */
export function colar(quadros, L, A, colunas, zoom = 1, fundo) {
  const linhas = Math.ceil(quadros.length / colunas), W = L * colunas * zoom, H = A * linhas * zoom, px = new Uint8Array(W * H * 4);
  quadros.forEach((q, i) => {
    const x0 = (i % colunas) * L, y0 = Math.floor(i / colunas) * A;
    for (let y = 0; y < A * zoom; y++) for (let x = 0; x < L * zoom; x++) {
      const o = ((y / zoom | 0) * L + (x / zoom | 0)) * 4, d = ((y0 * zoom + y) * W + x0 * zoom + x) * 4;
      if (q[o + 3]) px.set(q.subarray(o, o + 4), d); else if (fundo) px.set([...fundo, 255], d);
    }
  });
  return { px, W, H };
}
