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

L'app risponde su http://localhost:5173 e si apre su **/tutte**. Per default l'API è simulata nel browser con MSW: non serve nessun backend.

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

Aggiungendo `?demo=` all'indirizzo di una sezione, l'API simulata forza uno stato. Vale per Tutte, In osservazione, Storico e per la barra di stato del monitoraggio.

| Parametro | Effetto |
|---|---|
| `?demo=caricamento` | le liste non rispondono mai: si vedono gli skeleton; i conteggi dei tab mostrano "–"; la barra dice "Aggiornamento in corso…" |
| `?demo=vuoto` | le liste sono vuote: si vedono i messaggi di stato vuoto |
| `?demo=errore` | le liste rispondono 500: si vedono i messaggi di errore; la barra dice "Monitoraggio fallito alle 06:00" |

Esempi:
- http://localhost:5173/tutte?demo=errore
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

## Tab Tutte

Il primo tab, **Tutte** (`/tutte`), mostra tutte le gare non scadute presenti nel database, escluse quelle scartate dal filtro automatico, dalla più pertinente (`GET /api/tenders?open=true`, T8.1 del backend). Sopra le card la frase "Ci sono N gare aperte, di cui X rilevanti e Y in scadenza entro 7 giorni" e i filtri Tutte, Rilevanti, Pubblicate oggi/ieri/il giorno X (l'ultimo giorno TED presente in lista: il backend elabora i bandi del giorno prima), In scadenza, Da verificare. I vecchi indirizzi `/oggi` e `/oggi/gara/:id` portano a `/tutte`.

## Allegati di gara

Nel dettaglio di una gara, sezione **Documenti di gara**, il pulsante **Scarica allegati** chiede al backend di scaricare subito gli allegati (`POST /api/tenders/{id}/documents/download`). La chiamata può durare decine di secondi: il pulsante mostra uno spinner e il tempo trascorso. Il messaggio del backend compare così com'è, con i link cliccabili, colorato secondo l'esito (`downloaded`, `partial`, `not_available`, `retry_later`, `not_relevant`); la gara restituita aggiorna subito la lista dei documenti.

Ogni allegato scaricato ha il pulsante **Apri**, che scarica il file da `file_url` con il nome originale (`file_url` è risolto sull'indirizzo di `VITE_API_BASE_URL`). Se il backend risponde 409 il suo messaggio compare in un toast. Senza `file_url` resta il link alla pagina dell'ente.

## Tab Assistente

Il tab **Assistente** (`/assistente`) è una chat con l'agente in sola lettura del repository Monitoraggio_Gare_Agent. A sinistra domande e risposte, a destra il pannello **Ragionamento dell'agente** con i passi in tempo reale: strumenti chiamati, risultati, controllo delle fonti, tempo impiegato e velocità del modello.

Mentre l'agente lavora la risposta mostra la fase in corso con i secondi trascorsi; quando il modello inizia a scrivere compare la bozza, che lascia il posto alla risposta controllata appena il controllo delle fonti la approva. Sotto il titolo una pastiglia indica il modello in uso e se è ancora in preparazione.

La conversazione resta quando si passa a un altro tab e anche ricaricando la pagina (fino alla chiusura della scheda); "Nuova conversazione" la azzera. I numeri di pubblicazione nelle risposte aprono il dettaglio della gara sopra la chat.

- Sotto la risposta compare la tabella delle gare trovate, costruita dall'agente con i risultati della ricerca (fino a 100 gare); il testo del modello resta breve.
- Con il simulatore attivo (predefinito) le risposte sono di prova e usano le gare di esempio. `?demo=errore` simula un errore dell'assistente.
- Con l'agente vero: avviare `gare-agent serve` nel repository dell'agente (ascolta su `127.0.0.1:8100`) e il frontend con `VITE_USE_MOCKS=false`. Vite inoltra `/agent` all'agente; per un indirizzo diverso impostare `AGENT_PROXY_TARGET` prima di `npm run dev`.
- `VITE_AGENT_BASE_URL` cambia il percorso base delle chiamate (predefinito `/agent`).
- Il contratto dello stream è in `docs/AGENT_API.yaml` del repository dell'agente.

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
- **Allegati**: "Scarica allegati" impiega 2–3 secondi e ha esiti fissi per mostrare ogni caso: t02 non consentito, t05 parziale, t10 da riprovare, gare con rilevanza 1–2 non rilevanti, le altre scaricano tutto. "Apri" salva un file di testo di prova.
- **Assistente**: con il simulatore la risposta è sempre una tabella delle gare di esempio più pertinenti, con passi fissi.

## Struttura

```
src/
  app/         App, router, provider, hook di navigazione e utente corrente
  api/         client, endpoint, tipi, query e mutazioni (unico punto di accesso all'API)
  mocks/       handler MSW, store in memoria, fixture
  domain/      regole pure con test: date, formati, urgenza, report, filtri, lane, storico, ricerca, calendario
  styles/      token, stili globali, bottoni, intestazioni di pagina, animazioni
  components/  un componente per cartella, con il proprio CSS Module
  pages/       Tutte, In osservazione (pipeline e calendario), Storico, Ricerca, Assistente
e2e/           test Playwright
scripts/       screenshot e verifiche manuali con Playwright
```
