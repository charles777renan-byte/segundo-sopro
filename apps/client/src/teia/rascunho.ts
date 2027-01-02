import { caminhoNaTeia, custoDeRefazer, devolvidos, pontoAberto, pontosDa, problemaDe, semOPonto, type ArvoreDaConta, type PedidoDaArvore } from '@segundo-sopro/arvore';
import type { Resposta } from '@segundo-sopro/itens';

// O que a pessoa está montando na mesa. A tela acende na hora e pede ao servidor; se ele recusar, volta ao que
// ele disse por último. Não sabe de página nem de desenho.

/** Acende no clique, ou só marca e espera a confirmação. */
export type JeitoDeClicar = 'acender' | 'marcar';

export interface Rascunho {
  /** O que já está aceso, contando o que o servidor ainda não respondeu. */
  readonly meus: ReadonlySet<string>;
  /** Clicado e à espera da confirmação. */
  readonly marcados: ReadonlySet<string>;
  /** Devolver estes custa prata: espera a pessoa aceitar o preço. */
  readonly devolvendo: { pontos: ReadonlySet<string>; quantos: number; custo: number } | undefined;
  readonly restam: number;
  readonly podeDesfazer: boolean;
  jeito: JeitoDeClicar;
  receber(arvore: ArvoreDaConta): void;
  /** O que falta acender até um ponto, na ordem. Vazio se não há o que pegar. */
  caminhoAte(id: string): readonly string[];
  /** Por que não dá para pegar este caminho, ou nada se dá. */
  problema(caminho: readonly string[]): string | undefined;
  clicar(id: string): void;
  devolver(id: string): void;
  apagarTudo(): void;
  desfazer(): void;
  /** Aceita o que está marcado, ou o preço de devolver. */
  confirmar(): void;
  cancelar(): void;
}

export function criarRascunho(
  pedir: (pedido: PedidoDaArvore) => Promise<Resposta>,
  aviso: { mudou(novos: readonly string[]): void; recusou(porque: string): void },
): Rascunho {
  let arvore: ArvoreDaConta | undefined;
  let meus: ReadonlySet<string> = new Set();
  let marcados: ReadonlySet<string> = new Set();
  let devolvendo: Rascunho['devolvendo'];
  let historico: ReadonlySet<string>[] = [];
  let jeito: JeitoDeClicar = 'acender';
  /** Pedidos sem resposta. Enquanto houver um, a tela está à frente do que o servidor conta. */
  let esperando = 0;

  const comMarcados = () => new Set([...meus, ...marcados]);
  const saldo = () => arvore?.saldo ?? 0;
  const mudou = (novos: readonly string[] = []) => aviso.mudou(novos);

  async function plantar(pontos: ReadonlySet<string>): Promise<void> {
    const novos = [...pontos].filter((id) => !meus.has(id));
    meus = pontos;
    marcados = new Set();
    devolvendo = undefined;
    mudou(novos);
    esperando++;
    const resposta = await pedir({ tipo: 'plantar', pontos: [...pontos] });
    esperando--;
    if (resposta.ok) return;
    if (arvore) meus = new Set(pontosDa(arvore));
    historico = [];
    aviso.recusou(resposta.porque);
    mudou();
  }
  /** Tirar pontos pode custar: aí a pessoa vê o preço antes. */
  function propor(pontos: ReadonlySet<string>, lembrar = true): void {
    const [antes, depois] = [[...meus], [...pontos]];
    const custo = custoDeRefazer(antes, depois, arvore?.gratis ?? true);
    if (custo > 0) {
      marcados = new Set();
      devolvendo = { pontos, quantos: devolvidos(antes, depois), custo };
      return mudou();
    }
    if (lembrar) historico.push(meus);
    void plantar(pontos);
  }
  function problema(caminho: readonly string[]): string | undefined {
    const todos = [...comMarcados(), ...caminho];
    const falta = todos.length - saldo();
    if (caminho.length > 1 && falta > 0) return `Este caminho pede ${caminho.length} pontos, e você tem ${Math.max(0, caminho.length - falta)}.`;
    return problemaDe(todos, saldo());
  }

  return {
    get meus() {
      return meus;
    },
    get marcados() {
      return marcados;
    },
    get devolvendo() {
      return devolvendo;
    },
    get restam() {
      return Math.max(0, saldo() - meus.size - marcados.size);
    },
    get podeDesfazer() {
      return historico.length > 0 || marcados.size > 0;
    },
    get jeito() {
      return jeito;
    },
    set jeito(novo) {
      jeito = novo;
      marcados = new Set();
      mudou();
    },

    receber(nova) {
      const outraBuild = arvore && arvore.planta !== nova.planta;
      arvore = nova;
      if (esperando > 0) return;
      meus = new Set(pontosDa(nova));
      if (outraBuild) {
        historico = [];
        marcados = new Set();
        devolvendo = undefined;
      }
      mudou();
    },
    caminhoAte: (id) => (marcados.has(id) ? [] : caminhoNaTeia(comMarcados(), id)),
    problema,

    clicar(id) {
      if (marcados.has(id)) return this.devolver(id);
      if (meus.has(id)) return;
      if (!pontoAberto(id)) return aviso.recusou('As regiões das armas ainda estão fechadas: vão mudar junto com os poderes novos.');
      const caminho = this.caminhoAte(id);
      const porque = problema(caminho);
      if (porque) return aviso.recusou(porque);
      devolvendo = undefined;
      if (jeito === 'acender') return propor(new Set([...meus, ...caminho]));
      marcados = new Set([...marcados, ...caminho]);
      mudou();
    },
    devolver(id) {
      if (marcados.has(id)) {
        const ficam = semOPonto(comMarcados(), id);
        marcados = new Set([...marcados].filter((m) => ficam.has(m)));
        mudou();
      } else if (meus.has(id)) propor(semOPonto(meus, id));
    },
    apagarTudo: () => void (meus.size > 0 && propor(new Set())),
    desfazer() {
      if (marcados.size > 0) return this.cancelar();
      const antes = historico.pop();
      if (antes) propor(antes, false);
    },
    confirmar() {
      if (devolvendo) {
        historico.push(meus);
        void plantar(devolvendo.pontos);
      } else if (marcados.size > 0) propor(comMarcados());
    },
    cancelar() {
      marcados = new Set();
      devolvendo = undefined;
      mudou();
    },
  };
}
