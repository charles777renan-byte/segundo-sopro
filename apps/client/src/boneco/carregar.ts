import { MAIOR_LADO } from '@segundo-sopro/arte/guia';
import guia from '../arte/boneco/guia.json' with { type: 'json' };
import { descomprimir, lerCamada, type CamadaAberta, type ParteAberta } from './arquivo.ts';
import { juntar, type FolhaJunta } from './juntar.ts';

// Baixa as camadas de um personagem e as junta. Roda fora da página, em um Web Worker: abrir e juntar leva
// centésimos de segundo, e isso no meio da luta apareceria.

/** O que o Worker recebe: os endereços das camadas em uso, de dentro para fora. */
export interface PedidoDeJuncao {
  camadas: readonly { nome: string; endereco: string; partes?: readonly string[] }[];
}

/** Camadas abertas que ficam guardadas: trocar só a espada não baixa nem abre o resto de novo. */
const GUARDADAS = 48;
/** Milissegundos por camada. */
const LIMITE_DA_ESPERA = 60_000;
const abertas = new Map<string, Promise<CamadaAberta>>();
const partesDa: Readonly<Record<string, { partes: readonly string[] }>> = guia.camadas;

async function baixar(endereco: string): Promise<CamadaAberta> {
  const resposta = await fetch(endereco, { signal: AbortSignal.timeout(LIMITE_DA_ESPERA) });
  if (!resposta.ok) throw new Error(`O servidor respondeu ${resposta.status}`);
  return lerCamada(await descomprimir(new Uint8Array(await resposta.arrayBuffer())));
}

function abrir(endereco: string): Promise<CamadaAberta> {
  const pronta = abertas.get(endereco) ?? baixar(endereco);
  // Volta para o fim da fila: sai primeiro quem está há mais tempo sem uso
  abertas.delete(endereco);
  abertas.set(endereco, pronta);
  if (abertas.size > GUARDADAS) abertas.delete(abertas.keys().next().value!);
  // O que falhou pode ser pedido de novo
  pronta.catch(() => abertas.delete(endereco));
  return pronta;
}

export async function carregarEJuntar({ camadas }: PedidoDeJuncao): Promise<FolhaJunta> {
  const lidas = await Promise.all(camadas.map(({ endereco }) => abrir(endereco)));
  const partes = camadas.flatMap(({ nome, partes: quais }, i): ParteAberta[] =>
    partesDa[nome]!.partes.flatMap((parte, p) => (!quais || quais.includes(parte) ? [lidas[i]!.partes[p]!] : [])),
  );
  return juntar(partes, lidas[0]!.quadros, { linhas: guia.paleta.linhas, rosto: guia.paleta.rosto as [number, number] }, MAIOR_LADO);
}
