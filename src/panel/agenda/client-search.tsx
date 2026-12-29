// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { searchKey, type Client } from '../../domain/client';
import { formatPhone } from '../../text/words';
import { CurlGlyph } from '../../ui/curl-glyph';
import { TextField } from '../../ui/field';
import { usePanel } from '../panel-data';
import styles from './client-search.module.css';

const SHORTEST_SEARCH = 2;
const MOST_RESULTS = 4;

interface ClientSearchProps {
  name: string;
  problem: string | undefined;
  /** A ficha já escolhida some da lista de sugestões. */
  chosenId: string | null;
  onType: (name: string) => void;
  onChoose: (client: Client) => void;
}

/** O nome da cliente, com as fichas que combinam logo embaixo. */
export function ClientSearch({ name, problem, chosenId, onType, onChoose }: ClientSearchProps) {
  const { records } = usePanel();
  const wanted = searchKey(name);
  const found =
    chosenId === null && wanted.length >= SHORTEST_SEARCH
      ? records.clients.filter((client) => searchKey(client.name).includes(wanted))
      : [];
  return (
    <div className={styles.search}>
      <TextField
        label="Cliente"
        value={name}
        problem={problem}
        autoComplete="off"
        onChange={({ target }) => onType(target.value)}
      />
      {found.length > 0 && (
        <ul className={styles.results}>
          {found.slice(0, MOST_RESULTS).map((client) => (
            <li key={client.id}>
              <button type="button" onClick={() => onChoose(client)}>
                <span>{client.name}</span>
                <small>{formatPhone(client.phone)}</small>
                <CurlGlyph type={client.hair.type} length={26} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
