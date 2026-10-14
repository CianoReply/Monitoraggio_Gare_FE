# Decisioni di realizzazione

Punti in cui la specifica (`HANDOFF.md`) è ambigua o in conflitto con il prototipo (`prototipo-riferimento.dc.html`), e la scelta fatta. Regola generale: in caso di conflitto vale il prototipo.

| # | Punto | Scelta | Motivo |
|---|---|---|---|
| D1 | Icone | SVG inline copiati dal prototipo, niente `lucide-react` | Coincidenza visiva esatta, nessuna dipendenza in più |
| D2 | "Condividi" nel dettaglio | Copia l'URL **interno** del dettaglio (es. `/oggi/gara/t01`) | La specifica §8.5 lo chiede esplicitamente; il prototipo copiava l'URL TED solo perché non aveva rotte interne |
| D3 | "Riprova" con `?demo=errore` | Rimuove il parametro `?demo=` e ricarica i dati | Nel prototipo "Riprova" passa da caricamento a dati pronti; lasciando `?demo=errore` l'errore si ripresenterebbe sempre |
| D4 | Ambito di `?demo=` | Vale per tutte le sezioni insieme, inclusa la barra di stato (`errore` → "Monitoraggio fallito", `caricamento` → "Aggiornamento in corso…") | Comportamento del prototipo (`renderVals`, variabile `status`) |
| D5 | Titolo del calendario in "Lista settimanale" | "Prossime scadenze"; le frecce ‹ › riportano alla vista mese | Prototipo (`cal.label`, `cal.prev/next`) |
| D6 | Decisione presa dal dettaglio | Motivazione vuota: in Storico appare "Nessuna motivazione registrata" | Prototipo (`decisionOpts.pick`); la modifica della motivazione è fuori scope (§13) |
| D7 | Classe per i dati tecnici | `.data` (globale), equivalente a `.mono` del prototipo | Specifica §4 |
| D8 | `?demo=` letto dal mock | Gli handler MSW leggono `window.location.search`; il client API non inoltra il parametro | Il client resta identico verso il backend reale |
| D9 | File di dominio in più rispetto al §3 | `today.ts` (filtri e frase di Oggi) e `calendar.ts` (griglia del mese e lista settimanale) | Il §14 chiede di testare queste regole, ma il §3 non indica in quale file: tenerle separate rende i test più leggibili |
| D10 | Cosa vuol dire "in osservazione" | `watch_status` ≠ `none` **e** scadenza non passata (`isActiveWatch`). Vale per il bottone "Tieni d'occhio", il filtro "Nuove oggi", la sezione mostrata nella ricerca e la watchlist | Coincide con `GET /tenders?watch=active` (§6) e con `initWatch()` del prototipo |
| D11 | Urgenza di una gara scaduta nel calendario | Rossa con triangolo | Prototipo (`evOf`: `dl <= 3` comprende i valori negativi) |
| D12 | Calcolo dei giorni | Date ISO trattate in UTC | Il cambio dell'ora legale (25 ottobre) non sposta mai i conteggi dei giorni |
| D13 | Metadati degli esiti (etichetta, colore, forma, descrizione) | In `history.ts` (`DECISION_META`), riusati anche dal menu decisione del dettaglio | Un'unica fonte per Storico e Dettaglio |
| D14 | Filtri dello Storico nella query string | `periodo`, `esito`, `ente`, `cpv`, `importo`, `punteggio`; i valori non validi vengono ignorati | Il §5 chiede i filtri nella query string ma non ne indica i nomi |
