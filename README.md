# Monitoraggio Gare IT — Frontend

Frontend della web app interna che monitora le gare d'appalto IT pubblicate su TED.
È realizzato con React 18, TypeScript, Vite, React Router 6, TanStack Query e CSS Modules con token di stile. Non usa librerie di componenti UI.

- Specifica: [`HANDOFF.md`](HANDOFF.md)
- Prototipo di riferimento: `prototipo-riferimento.dc.html`
- Scelte di realizzazione nei punti ambigui: [`DECISIONS.md`](DECISIONS.md)

## Avvio

```bash
npm install && npm run dev
```

L'app risponde su http://localhost:5173 e si apre su **/oggi**. Per default l'API è simulata nel browser con MSW: non serve nessun backend.

| Comando | Cosa fa |
|---|---|
| `npm run dev` | server di sviluppo |
| `npm run build` | build di produzione in `dist/` |
| `npm run lint` | ESLint |
| `npm run typecheck` | controllo dei tipi TypeScript |
| `npm test` | test unitari Vitest (dominio, mock, componenti base) |
| `npm run e2e` | test end-to-end Playwright: schermate, criteri del §15, axe, responsive, reduced-motion |

Al primo uso di `npm run e2e` va installato il browser con `npx playwright install chromium`. Se il server di sviluppo è già acceso, i test lo riusano; altrimenti lo avviano loro.

## Stati demo: `?demo=`

Aggiungendo `?demo=` all'indirizzo di una sezione, l'API simulata forza uno stato. Vale per Oggi, In osservazione, Storico e per la barra di stato del monitoraggio.

| Parametro | Effetto |
|---|---|
| `?demo=caricamento` | le liste non rispondono mai: si vedono gli skeleton; i conteggi dei tab mostrano "–"; la barra dice "Aggiornamento in corso…" |
| `?demo=vuoto` | le liste sono vuote: si vedono i messaggi di stato vuoto |
| `?demo=errore` | le liste rispondono 500: si vedono i messaggi di errore; la barra dice "Monitoraggio fallito alle 06:00" |

Esempi:
- http://localhost:5173/oggi?demo=errore
- http://localhost:5173/osservazione?demo=vuoto
- http://localhost:5173/storico?demo=caricamento

"Riprova" toglie il parametro e ricarica i dati (DECISIONS.md D3).

## Collegare l'API reale

Tutte le chiamate passano da `src/api/`: `client.ts` per l'HTTP, `endpoints.ts` per i percorsi, `queries.ts` e `mutations.ts` per gli hook. I componenti non conoscono gli URL.

Bastano due variabili d'ambiente, per esempio in un file `.env.local`:

```bash
VITE_API_BASE_URL=https://api.example.it/api
VITE_USE_MOCKS=false
```

- `VITE_API_BASE_URL`: base degli endpoint del §6 (default `/api`).
- `VITE_USE_MOCKS`: con `false` il simulatore MSW non parte e le chiamate vanno al backend.

I contratti (tipi e percorsi) sono quelli del §6 di `HANDOFF.md`, in `src/api/types.ts` e `src/api/endpoints.ts`. Le mutazioni sono ottimistiche: la UI si aggiorna subito e poi si riallinea con la risposta del server.

### Backend Radar Gare IT in locale

Il backend (`Monitoraggio_Gare_BE`) espone queste API sotto `/api` (ADR-016 del backend).

1. Avvia il backend su http://localhost:8000: `docker compose up --build`, oppure `uvicorn backend.api.main:app --reload --workers 1` con `DATABASE_URL` impostata e le migrazioni applicate.
2. Nel file di configurazione locale (vedi sopra) imposta `VITE_USE_MOCKS=false` e `VITE_API_BASE_URL=/api`.
3. `npm run dev`: Vite inoltra `/api` al backend con il proxy di `vite.config.ts` (destinazione diversa: variabile `API_PROXY_TARGET`).

Il client invia l'intestazione `X-User-Name` con l'utente corrente: il backend la usa come autore di decisioni e revisioni. Dal backend importo, scadenza, pagina della fonte e ultima esecuzione possono mancare (`null`).

## Colore primario (segnaposto)

`#1F4FD1` è un **segnaposto** del Blu Reply. Per sostituirlo basta cambiare una riga in [`src/styles/tokens.css`](src/styles/tokens.css):

```css
--primary: #1F4FD1;
```

Tutti gli usi del primario derivano da questa variabile: sfondi tenui, focus, tab attivo, giorno corrente.

## Cosa resta simulato

- **Dati**: le 13 gare del prototipo, in `src/mocks/fixtures/tenders.ts`. Le date vengono spostate sulla data di oggi mantenendo gli scarti in giorni.
- **Backend**: `src/mocks/` (MSW). Lo stato è in memoria e si azzera ricaricando la pagina. La latenza è di 400–700 ms.
- **Utente corrente**: `useCurrentUser()` restituisce sempre `F. Ciano`. Non c'è autenticazione (fuori scope, §13).
- **Stato del monitoraggio**: orari fissi (ultimo giro alle 06:12, prossimo alle 06:00).
- **Link "Apri su TED"**: usano numeri di pubblicazione fittizi, quindi portano a pagine inesistenti.
- **Piattaforma dell'ente**: URL d'esempio `https://piattaforma-ente.example.it/gare`.

## Struttura

```
src/
  app/         App, router, provider, hook di navigazione e utente corrente
  api/         client, endpoint, tipi, query e mutazioni (unico punto di accesso all'API)
  mocks/       handler MSW, store in memoria, fixture
  domain/      regole pure con test: date, formati, urgenza, report, filtri, lane, storico, ricerca, calendario
  styles/      token, stili globali, bottoni, intestazioni di pagina, animazioni
  components/  un componente per cartella, con il proprio CSS Module
  pages/       Oggi, In osservazione (pipeline e calendario), Storico, Ricerca
e2e/           test Playwright
scripts/       screenshot e verifiche manuali con Playwright
```
