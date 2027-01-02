import type { DatabaseSync } from 'node:sqlite';

/** Até a versão 7 cada conjunto tinha as suas peças. Devolve um progresso de hoje a esse formato, para testar a passagem. */
export function comConjuntos(banco: DatabaseSync): void {
  banco.exec(`
    CREATE TABLE antigos (
      conta INTEGER NOT NULL REFERENCES contas (id),
      conjunto INTEGER NOT NULL CHECK (conjunto BETWEEN 1 AND 3),
      lugar TEXT NOT NULL,
      item INTEGER NOT NULL REFERENCES itens (id),
      PRIMARY KEY (conta, conjunto, lugar)
    ) STRICT, WITHOUT ROWID;
    INSERT INTO antigos SELECT conta, iif(lugar = 'segunda', 2, 1), iif(lugar = 'segunda', 'arma', lugar), item FROM vestidos;
    DROP TABLE vestidos;
    ALTER TABLE antigos RENAME TO vestidos;
    PRAGMA user_version = 7;`);
}
