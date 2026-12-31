import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const VERSAO = 1;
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

export const hoje = () => new Date().toISOString().slice(0, 10);

/** Abre o arquivo do progresso, e o cria na primeira vez. `:memory:` não grava nada: é para testes. */
export function abrirBanco(caminho: string): DatabaseSync {
  if (caminho !== ':memory:') mkdirSync(dirname(caminho), { recursive: true });
  const banco = new DatabaseSync(caminho);
  // Se o servidor cair no meio, o que estava pela metade some inteiro
  banco.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 2000;');
  const { user_version: versao } = banco.prepare('PRAGMA user_version').get() as { user_version: number };
  if (versao > VERSAO) throw new Error('O progresso salvo é de uma versão mais nova do jogo.');
  if (versao === 0) banco.exec(`BEGIN IMMEDIATE; ${TABELAS} PRAGMA user_version = ${VERSAO}; COMMIT;`);
  banco.prepare('DELETE FROM pedidos WHERE dia < ?').run(new Date(Date.now() - DIAS_DOS_PEDIDOS * 864e5).toISOString().slice(0, 10));
  return banco;
}
