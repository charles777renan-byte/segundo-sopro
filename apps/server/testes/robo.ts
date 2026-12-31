import { lerFoto, type Foto } from '@segundo-sopro/rede';
import {
  BASES, custoDeRestaurar, MATERIAIS, naBolsa, nomeDoItem, podeVestir, type Achado, type Conta, type Item, type Pedido,
} from '@segundo-sopro/itens';
import { DT } from '@segundo-sopro/sim';
import { criarAventuras } from '../src/aventuras.ts';
import { abrirContas } from '../src/conta/contas.ts';
import { criarPartida } from '../src/partida.ts';
import { decidir } from './simulado.ts';

/** Sorteio com semente, para o robô contar sempre a mesma história. */
function sorteio(s: number): () => number {
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

/** Um robô com relógio de mentira: joga pelo que a foto mostra, como uma pessoa, só que mais rápido. */
export function criarRobo(semente: number) {
  const contas = abrirContas(':memory:', sorteio(semente));
  const numero = contas.entrar('robo');
  const aventuras = criarAventuras(contas, sorteio(semente + 1));
  const partida = criarPartida({ semente: () => semente, aoPassar: aventuras.passou, aoRecomecar: aventuras.recomecou });
  let foto!: Foto;
  let conta!: Conta;
  let achados: readonly Achado[] = [];
  const id = partida.entrar((bytes) => (foto = lerFoto(bytes)), aventuras.preparar(numero));
  aventuras.entrar(partida.mundo, id, numero, { aoMudar: (c) => (conta = c), aoAchar: (a) => (achados = a), aoAvisar: () => {} });
  let [agora, passos, pedidos] = [100, 0, 0];

  return {
    get conta() {
      return conta;
    },
    /** Como as regras o veem, pela última foto. */
    get eu() {
      return foto.eu;
    },
    contas,
    pedir: (pedido: Pedido) => aventuras.pedir(id, `robo-${++pedidos}`, pedido),
    cacar() {
      passos++;
      agora += DT;
      const comandos = decidir(foto, passos, 1);
      const [achado] = achados;
      // Vai buscar o que brilha
      if (achado) {
        const [dx, dz] = [achado.x - foto.eu.x, achado.z - foto.eu.z];
        const distancia = Math.max(0.1, Math.hypot(dx, dz));
        Object.assign(comandos, { moverX: dx / distancia, moverZ: dz / distancia });
      }
      partida.receber(id, [{ numero: passos, comandos }]);
      partida.tentar(agora);
      if (foto.eu.vida <= 0) partida.recomecar(id, 0);
    },
    passos: () => passos,
  };
}

type Robo = ReturnType<typeof criarRobo>;

/** Restaura e veste a primeira relíquia que der, comprando o que falta. Responde o nome dela. */
export function usarAOficina(robo: Robo): string | undefined {
  const { conta } = robo;
  const daParaVestir = (item: Item) => podeVestir({ ...item, quebrada: false }, conta.maestrias);
  for (const item of naBolsa(conta).filter((i) => i.quebrada && daParaVestir(i))) {
    const { material } = BASES[item.base]!;
    const { prata, materiais } = custoDeRestaurar(item);
    const falta = Math.max(0, materiais[material]! - (conta.pilhas[material] ?? 0));
    const temDoMonstro = Object.entries(materiais).every(([id, n]) => id === material || (conta.pilhas[id] ?? 0) >= n);
    if (!temDoMonstro || conta.prata < prata + falta * MATERIAIS[material]!.preco!) continue;
    const feitos = [
      falta === 0 || robo.pedir({ tipo: 'comprar', id: material, quantos: falta }).ok,
      robo.pedir({ tipo: 'restaurar', item: item.id }).ok,
      robo.pedir({ tipo: 'vestir', conjunto: 1, item: item.id }).ok,
    ];
    if (feitos.includes(false)) throw new Error(`a oficina recusou: ${feitos}`);
    return nomeDoItem(item);
  }
  return undefined;
}
