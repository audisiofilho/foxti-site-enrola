// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { useState } from 'react';
import { useSearchParams } from 'wouter';
import { searchKey, summarizeClient, type Client } from '../../domain/client';
import { formatShortDay } from '../../text/when';
import { countOf } from '../../text/words';
import { CurlGlyph } from '../../ui/curl-glyph';
import { TextField } from '../../ui/field';
import { PageHeader, PanelPage } from '../page-header';
import { usePanel } from '../panel-data';
import { ClientSheet } from './client-sheet';
import styles from './clients-page.module.css';

const FIRST_RESULTS = 25;

/** Fichas com busca. No computador, a lista e a ficha ficam lado a lado. */
export function ClientsPage() {
  const { records } = usePanel();
  const [address, setAddress] = useSearchParams();
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(FIRST_RESULTS);

  const wanted = searchKey(search);
  const digits = search.replace(/\D/g, '');
  const matches = (client: Client) =>
    searchKey(client.name).includes(wanted) || (digits !== '' && client.phone.includes(digits));
  const found = records.clients
    .filter(matches)
    .toSorted((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const open = records.clients.find(({ id }) => id === address.get('ficha'));

  return (
    <PanelPage>
      <PageHeader title="Clientes">
        {countOf(records.clients.length, 'ficha', 'fichas')}. Quem marca pelo site ganha uma sem
        ninguém digitar.
      </PageHeader>
      <div className={styles.layout} data-open={open !== undefined}>
        <div className={styles.list}>
          <TextField
            label="Buscar por nome ou telefone"
            type="search"
            value={search}
            onChange={({ target }) => setSearch(target.value)}
          />
          {found.length === 0 ? (
            <p>Nenhuma ficha com “{search}”. Confira o nome ou busque pelo telefone.</p>
          ) : (
            <ul>
              {found.slice(0, limit).map((client) => (
                <ClientRow
                  key={client.id}
                  client={client}
                  isOpen={client === open}
                  onOpen={() => setAddress({ ficha: client.id })}
                />
              ))}
            </ul>
          )}
          {found.length > limit && (
            <button type="button" className={styles.more} onClick={() => setLimit(found.length)}>
              Mostrar mais {found.length - limit}
            </button>
          )}
        </div>
        {open ? (
          <ClientSheet key={open.id} client={open} onClose={() => setAddress({})} />
        ) : (
          <p className={styles.hint}>Escolha alguém na lista para abrir a ficha.</p>
        )}
      </div>
    </PanelPage>
  );
}

interface ClientRowProps {
  client: Client;
  isOpen: boolean;
  onOpen: () => void;
}

function ClientRow({ client, isOpen, onOpen }: ClientRowProps) {
  const { records } = usePanel();
  const { last, next, noShows } = summarizeClient(client.id, records.appointments);
  return (
    <li>
      <button type="button" className={styles.row} aria-pressed={isOpen} onClick={onOpen}>
        <CurlGlyph type={client.hair.type} length={30} className={styles.hair} />
        <span className={styles.who}>
          <strong>{client.name}</strong>
          <span>
            {next && `Vem ${formatShortDay(next.date)}`}
            {!next && last && `Veio ${formatShortDay(last.date)}`}
            {!next && !last && 'Ainda não veio'}
          </span>
        </span>
        {noShows > 0 && (
          <span className={styles.noShows}>{countOf(noShows, 'falta', 'faltas')}</span>
        )}
      </button>
    </li>
  );
}
