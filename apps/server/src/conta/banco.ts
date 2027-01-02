import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const VERSAO = 8;
/** Depois disto, ninguém mais repete um pedido antigo. */
const DIAS_DOS_PEDIDOS = 7;

const TABELAS = `
CREATE TABLE contas (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE,
  prata INTEGER NOT NULL DEFAULT 0 CHECK (prata >= 0),
  consumivel TEXT,
  reliquias INTEGER NOT NULL DEFAULT 0,
  sem_rara INTEGER NOT NULL DEFAULT 0
) STRICT;

-- Um item nunca é apagado: ganha um fim. A origem única impede que o mesmo nasça duas vezes.
CREATE TABLE itens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conta INTEGER NOT NULL REFERENCES contas (id),
  origem TEXT NOT NULL UNIQUE,
  base TEXT NOT NULL,
  raridade TEXT NOT NULL,
  atributos TEXT NOT NULL,
  qualidade REAL NOT NULL,
  durabilidade INTEGER NOT NULL CHECK (durabilidade BETWEEN 0 AND durabilidade_maxima),
  durabilidade_maxima INTEGER NOT NULL,
  quebrada INTEGER NOT NULL,
  famosa TEXT,
  fim TEXT
) STRICT;
CREATE INDEX itens_da_conta ON itens (conta) WHERE fim IS NULL;

CREATE TABLE vestidos (
  conta INTEGER NOT NULL REFERENCES contas (id),
  conjunto INTEGER NOT NULL CHECK (conjunto BETWEEN 1 AND 3),
  lugar TEXT NOT NULL,
  item INTEGER NOT NULL REFERENCES itens (id),
  PRIMARY KEY (conta, conjunto, lugar)
) STRICT, WITHOUT ROWID;

CREATE TABLE pilhas (
  conta INTEGER NOT NULL REFERENCES contas (id),
  id TEXT NOT NULL,
  quantos INTEGER NOT NULL CHECK (quantos >= 0),
  PRIMARY KEY (conta, id)
) STRICT, WITHOUT ROWID;

CREATE TABLE maestrias (
  conta INTEGER NOT NULL REFERENCES contas (id),
  familia TEXT NOT NULL,
  pontos INTEGER NOT NULL,
  PRIMARY KEY (conta, familia)
) STRICT, WITHOUT ROWID;

-- Tudo o que entrou e saiu, por dia e motivo. A soma tem de bater com o que as contas têm.
CREATE TABLE livro (
  conta INTEGER NOT NULL REFERENCES contas (id),
  dia TEXT NOT NULL,
  motivo TEXT NOT NULL,
  coisa TEXT NOT NULL,
  entrou INTEGER NOT NULL DEFAULT 0,
  saiu INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (conta, dia, motivo, coisa)
) STRICT, WITHOUT ROWID;

-- O que já foi feito, gravado junto com a mudança. É o que torna seguro repetir.
CREATE TABLE pedidos (
  conta INTEGER NOT NULL REFERENCES contas (id),
  chave TEXT NOT NULL,
  resposta TEXT NOT NULL,
  dia TEXT NOT NULL,
  PRIMARY KEY (conta, chave)
) STRICT, WITHOUT ROWID;
`;

/** O que cada versão acrescentou à anterior. A posição 0 leva da versão 1 à 2, e assim por diante. */
const MUDANCAS = [
  `
CREATE TABLE personagens (
  conta INTEGER PRIMARY KEY REFERENCES contas (id),
  nome TEXT NOT NULL,
  -- O nome sem acento, maiúscula nem espaço: dois parecidos demais não passam
  chave TEXT NOT NULL UNIQUE,
  aparencia TEXT NOT NULL,
  origem TEXT NOT NULL,
  bencao TEXT NOT NULL,
  titulo TEXT,
  -- O diário, os Faróis e onde a pessoa parou, em JSON
  estado TEXT NOT NULL
) STRICT;
`,
  `
CREATE TABLE arvores (
  conta INTEGER PRIMARY KEY REFERENCES contas (id),
  -- A versão da árvore em que os pontos foram guardados
  versao INTEGER NOT NULL,
  planta INTEGER NOT NULL CHECK (planta BETWEEN 0 AND 2),
  -- As três builds salvas e os galhos das armas, em JSON
  plantas TEXT NOT NULL,
  galhos TEXT NOT NULL,
  -- O último dia em que refazer é grátis porque a árvore mudou
  gratis_ate TEXT
) STRICT;

-- Os gravados. Partidos, inteiros e pó ficam nas pilhas, e o livro os conta
CREATE TABLE entalhes (
  conta INTEGER NOT NULL REFERENCES contas (id),
  id TEXT NOT NULL,
  PRIMARY KEY (conta, id)
) STRICT, WITHOUT ROWID;
`,
  // A teia é uma só: os galhos das armas viraram regiões dela
  'ALTER TABLE arvores DROP COLUMN galhos;',
  `
-- Os poderes achados são da pessoa para sempre
CREATE TABLE poderes (
  conta INTEGER NOT NULL REFERENCES contas (id),
  id TEXT NOT NULL,
  dia TEXT NOT NULL,
  PRIMARY KEY (conta, id)
) STRICT, WITHOUT ROWID;

-- O que está em cada botão, em JSON
CREATE TABLE cintos (
  conta INTEGER PRIMARY KEY REFERENCES contas (id),
  cintos TEXT NOT NULL
) STRICT;
`,
  // As habilidades deixaram de vir das peças. Quem já jogava fica com todas, e 'contas.ts' põe cada uma no botão em que já estava
  `
INSERT INTO poderes (conta, id, dia)
  SELECT contas.id, dela.value, date('now')
  FROM contas, json_each('["corteQueAvanca","danca","muralha","provocar","flechaDividida","temporal","instinto","marcar","esfera","chamas","barreira","recuperar"]') AS dela
  WHERE true ON CONFLICT DO NOTHING;
ALTER TABLE contas ADD COLUMN botoes_das_pecas INTEGER NOT NULL DEFAULT 0;
UPDATE contas SET botoes_das_pecas = 1;
`,
  // O cadeado e a marca de novidade. O que a pessoa já tinha não é novo nem está trancado
  `
ALTER TABLE itens ADD COLUMN trancada INTEGER NOT NULL DEFAULT 0;
ALTER TABLE itens ADD COLUMN nova INTEGER NOT NULL DEFAULT 0;
`,
  // Os três conjuntos viraram uma armadura só e duas armas: a da mão e a reserva. Fica no corpo o conjunto em
  // que a pessoa parou, e a reserva é a arma do primeiro dos outros. O resto volta para a bolsa, trancado
  `
CREATE TEMP TABLE escolha AS
  SELECT id AS conta, coalesce((SELECT json_extract(estado, '$.lugar.conjunto') FROM personagens WHERE conta = contas.id), 1) AS mao, 0 AS reserva FROM contas;
UPDATE escolha SET reserva = coalesce((
  SELECT min(v.conjunto) FROM vestidos v WHERE v.conta = escolha.conta AND v.lugar = 'arma' AND v.conjunto <> escolha.mao
    AND v.item NOT IN (SELECT item FROM vestidos w WHERE w.conta = v.conta AND w.conjunto = escolha.mao)), 0);
UPDATE itens SET trancada = 1 WHERE id IN (SELECT item FROM vestidos);

CREATE TABLE no_corpo (
  conta INTEGER NOT NULL REFERENCES contas (id),
  -- Um por lugar; 'arma' e 'segunda' são as duas armas
  lugar TEXT NOT NULL,
  item INTEGER NOT NULL UNIQUE REFERENCES itens (id),
  PRIMARY KEY (conta, lugar)
) STRICT, WITHOUT ROWID;
INSERT INTO no_corpo SELECT v.conta, v.lugar, v.item FROM vestidos v JOIN escolha e ON e.conta = v.conta AND v.conjunto = e.mao;
INSERT INTO no_corpo SELECT v.conta, 'segunda', v.item FROM vestidos v JOIN escolha e ON e.conta = v.conta AND v.conjunto = e.reserva WHERE v.lugar = 'arma';
DROP TABLE vestidos;
ALTER TABLE no_corpo RENAME TO vestidos;
-- O que fica no corpo não precisa de cadeado: o desmanche já o recusa
UPDATE itens SET trancada = 0 WHERE id IN (SELECT item FROM vestidos);

UPDATE cintos SET cintos = (
  SELECT json_array(json(coalesce(json_extract(cintos.cintos, '$[' || (mao - 1) || ']'), '{}')), json(coalesce(CASE WHEN reserva > 0 THEN json_extract(cintos.cintos, '$[' || (reserva - 1) || ']') END, '{}')))
  FROM escolha WHERE escolha.conta = cintos.conta);
UPDATE personagens SET estado = json_remove(json_set(estado, '$.lugar.mao', 1), '$.lugar.conjunto') WHERE json_extract(estado, '$.lugar') IS NOT NULL;
DROP TABLE escolha;
`,
];

export const hoje = () => new Date().toISOString().slice(0, 10);

/** Abre o arquivo do progresso, e o cria na primeira vez. `:memory:` não grava nada: é para testes. */
export function abrirBanco(caminho: string): DatabaseSync {
  if (caminho !== ':memory:') mkdirSync(dirname(caminho), { recursive: true });
  const banco = new DatabaseSync(caminho);
  // Se o servidor cair no meio, o que estava pela metade some inteiro
  banco.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 2000;');
  const { user_version: versao } = banco.prepare('PRAGMA user_version').get() as { user_version: number };
  if (versao > VERSAO) throw new Error('O progresso salvo é de uma versão mais nova do jogo.');
  if (versao < VERSAO) {
    // Antes de mexer no progresso de alguém, guarda uma cópia inteira ao lado
    const copia = `${caminho}.versao${versao}`;
    if (versao > 0 && caminho !== ':memory:' && !existsSync(copia)) banco.prepare('VACUUM INTO ?').run(copia);
    const falta = versao === 0 ? [TABELAS, ...MUDANCAS] : MUDANCAS.slice(versao - 1);
    banco.exec(`BEGIN IMMEDIATE; ${falta.join('\n')} PRAGMA user_version = ${VERSAO}; COMMIT;`);
  }
  banco.prepare('DELETE FROM pedidos WHERE dia < ?').run(new Date(Date.now() - DIAS_DOS_PEDIDOS * 864e5).toISOString().slice(0, 10));
  return banco;
}
