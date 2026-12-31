import { itemNovo, naBolsa, type Pedido } from '@segundo-sopro/itens';
import { abrirContas, type Contas } from '../src/conta/contas.ts';

/**
 * Uma sequência fixa de operações: a mesma, feita de uma vez ou aos pedaços, tem de dar na mesma conta.
 * Responde se foi atendida.
 */
export function operar(contas: Contas, conta: number, i: number): boolean {
  const chave = `op-${i}`;
  const pedir = (pedido: Pedido) => contas.pedir(conta, chave, pedido).ok;
  const daBolsa = naBolsa(contas.ver(conta));
  switch (i % 8) {
    case 0:
      contas.receber(conta, chave, { prata: 100, pilhas: { cobre: 3, presaPequena: 1 }, pontos: { espadaLonga: 2 } });
      return true;
    case 1:
      return contas.pegar(conta, chave, { ...itemNovo('espadaLonga1', 'incomum', [{ id: 'danoDaArma', valor: 3 }]), quebrada: true }).ok;
    case 2:
      return pedir({ tipo: 'comprar', id: 'cobre', quantos: 9 });
    case 3:
      return pedir({ tipo: 'criar', base: 'espadaLonga1', raridade: 'comum' });
    case 4:
      return pedir({ tipo: 'restaurar', item: daBolsa.find((item) => item.quebrada)?.id ?? 1 });
    case 5:
      return pedir({ tipo: 'vestir', conjunto: 1, item: daBolsa.find((item) => !item.quebrada)?.id ?? 1 });
    case 6:
      contas.cair(conta, chave, 1);
      return true;
    default:
      return pedir({ tipo: 'desmanchar', item: daBolsa.at(-1)?.id ?? 1 });
  }
}

/** Rodando sozinho: repete as operações pedidas e segue sem parar, avisando cada uma, até alguém o derrubar. */
if (import.meta.main) {
  const [arquivo, comeco, ...repetir] = process.argv.slice(2);
  const contas = abrirContas(arquivo!);
  const conta = contas.entrar('ana');
  for (const i of repetir) operar(contas, conta, Number(i));
  for (let i = Number(comeco); ; i++) {
    process.stdout.write(`${i} ${operar(contas, conta, i) ? 'feita' : 'recusada'}\n`);
    // Deixa o aviso sair antes da próxima
    await new Promise((seguir) => setImmediate(seguir));
  }
}
