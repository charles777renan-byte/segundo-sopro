import type { Efeitos } from './build.ts';
import type { Linha } from './equipamento.ts';

// O que cada peça de armadura faz o tempo todo, sem apertar nada. É escrito com as mesmas palavras da teia:
// números em certa hora e "ao fazer isto, acontece aquilo". As botas já dão a esquiva.

const SEM: Efeitos['somas'] = {};
const efeitos = (resto: Partial<Efeitos>): Efeitos => ({ somas: SEM, regras: [], ...resto });

export const DA_ARMADURA: Readonly<Record<'peito' | 'elmo', Readonly<Record<Linha, Efeitos>>>> = {
  peito: {
    // Ferro que aprende: cada golpe deixa o próximo mais fraco
    guardiao: efeitos({ gatilhos: [{ id: 'peito-guardiao', ao: 'levarDano', acontece: { soma: 'defesa', valor: 0.05, tempo: 4, ate: 4 } }] }),
    // Sangue-frio: acertar em cheio deixa o passo mais leve
    cacador: efeitos({ gatilhos: [{ id: 'peito-cacador', ao: 'critico', acontece: { soma: 'velocidade', valor: 0.06, tempo: 3, ate: 3 } }] }),
    // Manto que bebe: o golpe que chega vira Sopro
    arcanista: efeitos({ gatilhos: [{ id: 'peito-arcanista', ao: 'levarDano', acontece: { sopro: 6 }, espera: 1 }] }),
  },
  elmo: {
    // Voz de comando: derrubar muitos devolve vida
    guardiao: efeitos({ gatilhos: [{ id: 'elmo-guardiao', ao: 'derrubar', cada: 8, acontece: { cura: 5 } }] }),
    // Faro: quem já está ferido não escapa
    cacador: efeitos({ daHora: [{ soma: 'dano', valor: 0.15, quando: 'alvoFraco' }] }),
    // Mente acesa: o Sopro volta mais depressa
    arcanista: efeitos({ somas: { soproPorSegundo: 1 } }),
  },
};
