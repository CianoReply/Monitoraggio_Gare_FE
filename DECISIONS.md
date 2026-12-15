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
| D15 | Date scritte dentro i testi delle fixture | Spostate anche quelle del "Sopralluogo" (t03, t05), perché servono a decidere. Non spostata la data dentro la motivazione di t13 ("Offerta presentata il 29 settembre") | È testo storico libero; spostarlo richiederebbe di riscrivere la frase |
| D16 | `?demo=` e ricerca/dettaglio | `?demo=` vale solo per le tre liste (Oggi, In osservazione, Storico) e per lo stato del monitoraggio; ricerca e dettaglio rispondono sempre | Il §9 elenca gli stati solo per queste tre sezioni; nel prototipo la ricerca ignora lo stato demo |
| D17 | Orari della barra di stato | Il mock risponde `ok` alle 06:12, `failed`/`running` alle 06:00, prossimo giro domani alle 06:00. I testi "06:00" di §9 si leggono da `last_run_at` / `next_run_at` | Il §9 chiede che gli orari vengano dall'endpoint di stato |
| D18 | Id dei campi del report | `f01` … `f11`, nell'ordine di `fieldsFor()` del prototipo | Il §6 aggiunge `id` senza indicarne il formato |
| D19 | `watched_at` quando una gara viene rimossa e poi riaggiunta | Alla riaggiunta diventa la data di oggi; contrassegnare una gara già seguita non cambia la data | Prototipo (`setWatch` conserva `added_at` se la gara è già nella watchlist) |
| D20 | Tab principali | Link (`<a href>`) e non `<button>` | Sono navigazione tra rotte: si possono aprire in una nuova scheda, e il §11 ammette `<a href>` |
| D21 | Tab attivo durante la ricerca | Resta quello della sezione di partenza, che viene ricordata nello stato della navigazione. "Chiudi ricerca", "Torna alla sezione" e × riportano lì | Prototipo (`s.tab` non cambia mentre si cerca) con la rotta `/cerca` del §5 |
| D22 | Conteggi dei tab con `?demo=vuoto` | "0" (numero reale); "–" durante il caricamento e in errore | Il §9 chiede "–" solo durante il caricamento; il prototipo mostrava "–" in ogni stato non normale, ma "0" è l'informazione corretta |
| D23 | Barra di stato prima della risposta | Spazio riservato e invisibile, nessun testo provvisorio | Evita di mostrare uno stato non ancora noto e lo spostamento del layout |
| D24 | Nome accessibile di chip e tab | Spazio tra etichetta e conteggio ("Tutte 6"), invisibile nel layout flex | Senza lo spazio i lettori di schermo leggevano "Tutte6" |
| D25 | Livello dei titoli delle card | `h2` nelle griglie (Oggi, Ricerca), `h3` dentro le lane (che hanno già un `h2`) | Il prototipo usa sempre `h3` sotto l'`h1` di pagina: si salterebbe un livello, cosa che axe segnala (`heading-order`) |
| D26 | Filtro attivo di Oggi | Stato della pagina, conservato mentre si apre e si chiude il dettaglio (la lista resta montata); si azzera cambiando sezione | Prototipo (`todayFilter` nello stato); il §5 non lo mette nell'URL |
| D27 | Ritardo d'ingresso delle card | 45 ms × indice (max 8) in Oggi; 40 ms nelle lane e nella ricerca | Prototipo (`delay` di Oggi, delle lane e della ricerca); il tetto di 8 elementi viene dal §10 |
| D28 | Parametri del calendario | `?vista=mese` (predefinita) o `?vista=settimane`, `&mese=AAAA-MM` (predefinito: mese corrente); i cambi sostituiscono la voce nella cronologia | §5; `replace` evita di riempire la cronologia del browser a ogni freccia |
| D29 | Filtri della pipeline | Stato della pagina, non nell'URL; il calendario mostra tutte le gare seguite, senza filtri | Prototipo (`wf` nello stato; i chip compaiono solo nella vista Pipeline) |
| D30 | Eventi del calendario sotto 760px | Si vede solo il marcatore e il titolo viene tagliato dalla larghezza della cella (circa 40px a 390px); l'evento resta cliccabile e ha l'`aria-label` completo | Stesso CSS del prototipo (`.ev`, `.cal-day` a 76px). Limite segnalato: se serve leggibilità su mobile, va rivisto il design |
| D31 | Legenda del calendario | Lista `<ul>` con etichetta "Legenda urgenza" | Stesso aspetto del prototipo, con una struttura che i lettori di schermo annunciano come elenco |
| D32 | Riga dei metadati nella timeline | Data seguita da uno spazio e dal dettaglio ("3 ott 2026 n. 598041-2026", "8 ott 2026 da A. Rinaldi") | Prototipo (`<span class="mono">{{st.date}}</span> {{st.meta}}`); il "·" del §8.4 è descrittivo |
| D33 | Titoli delle voci dello storico | `h2` (il prototipo usa `h3`) | Gerarchia dei titoli, come D25 |
| D34 | Timeline e `aria-controls` | Il bottone "Timeline" ha `aria-expanded` e, quando la timeline è aperta, `aria-controls` che punta alla lista dei passi | Collega il bottone al contenuto che mostra (§11) |
| D35 | Pannello di dettaglio | `role="dialog"` con `aria-modal`, in un portale su `body`; mentre è aperto `#root` diventa `inert`; il velo è un `<button aria-label="Chiudi dettaglio">` fuori dall'ordine di tabulazione (c'è già il bottone ×) | §8.5 e §11; `inert` impedisce a tastiera e lettori di schermo di raggiungere la lista sotto |
| D36 | Toast con il pannello aperto | Anche il Toast va in un portale su `body` | Altrimenti, dentro `#root` reso inerte, non verrebbe annunciato |
| D37 | Tasto Esc | Chiude prima il menu decisione o la correzione in corso, poi il pannello | Evita di perdere una correzione o di chiudere il pannello per sbaglio |
| D38 | Menu decisione da tastiera | All'apertura il focus va alla voce attuale (o alla prima); frecce ↑/↓ per muoversi; dopo la scelta il focus torna al bottone | Il §11 chiede che tutta l'interfaccia sia usabile da tastiera; il prototipo non lo specifica |
| D39 | Dettaglio di una gara inesistente | Il pannello non si apre e si torna alla lista sottostante | Il §8.5 non prevede uno stato di errore per il dettaglio |
| D40 | Apertura immediata del dettaglio | Si mostra subito la copia della gara già presente nelle liste, poi la si aggiorna con `GET /tenders/:id` | Nel prototipo il pannello è istantaneo |
| D41 | Footer "revisionato da" a parità di data | `reviewed_at` è una data senza ora: con più revisioni nello stesso giorno vince la prima trovata | Stesso ordinamento del prototipo (`revd.sort` sulla data). Se il backend fornirà data e ora, l'ordinamento sarà esatto |
| D42 | Link esterni (TED, piattaforma dell'ente) | Testo nascosto per i lettori di schermo "(si apre in una nuova scheda)" e `rel="noopener noreferrer"` | Accessibilità e sicurezza, senza cambiare l'aspetto |
| D43 | Correzione di un campo | Invio salva, Esc annulla; il focus va all'input all'apertura e torna a "Correggi" alla chiusura | Uso da tastiera (§11) |
| D44 | Ricerca in attesa di risposta | Intestazione visibile subito; il conteggio e le card compaiono all'arrivo dei risultati. Durante le ricerche successive restano i risultati precedenti finché arrivano i nuovi | Il prototipo filtra in locale e non ha uno stato di caricamento per la ricerca; così si evitano sfarfallii digitando |
| D45 | Ordine dei risultati | Quello delle gare nell'API (fixture t01…t13) | Prototipo (`all.filter`) |
| D46 | Contrasto della descrizione e del messaggio vuoto delle lane | `#5F6670` invece di `#6B7280` del prototipo | Sul fondo `#F2F2EE` il valore originale dà 4.28:1, sotto la soglia AA che axe segnala; `#5F6670` (5.2:1) è un grigio già presente nel prototipo |
| D47 | Numero dei giorni fuori mese nel calendario | `#71767E` invece di `#B9BCC2` | Il valore originale su bianco non raggiunge 4.5:1. Resta più chiaro dei giorni del mese (`#4B5563`) e la cella fuori mese non ha fondo, quindi la differenza si vede ancora |
| D48 | Contenitori di caricamento | `role="status"` con `aria-busy` e `aria-label` | Un `aria-label` su un `div` senza ruolo non è valido (axe `aria-prohibited-attr`); così il caricamento viene anche annunciato |
| D49 | Elemento del pannello di dettaglio | `<div role="dialog">` invece di `<aside>` | Il ruolo `dialog` non è ammesso su `<aside>` (axe `aria-allowed-role`) |
| D50 | Tab Assistente | Quarto tab, rotta `/assistente`, senza conteggio. I tab hanno larghezza automatica e l'indicatore misura il tab attivo | Con quattro colonne uguali "Storico decisioni" e il suo conteggio non entrano nella barra |
| D51 | Collegamento con l'agente | `POST /agent/ask` con risposta in stream di eventi (contratto `docs/AGENT_API.yaml` del repository dell'agente), letto con `fetch` e non con `EventSource` | `EventSource` permette solo GET; la domanda va nel corpo, non nell'URL |
| D52 | Pannello "Ragionamento dell'agente" | Mostra gli eventi della traccia della domanda tradotti in passi (strumenti, risultati, controllo delle fonti, avvisi). Il ragionamento del modello compare solo quando il modello lo fornisce | Con il modello locale a ragionamento spento non esiste un "pensiero" da mostrare; il pannello mostra la stessa fonte delle tracce |
| D53 | Risposte in markdown | Lettore interno per paragrafi, elenchi, tabelle, grassetto, codice e link http/https; nessun HTML interpretato | Niente dipendenze nuove e nessun rischio di HTML iniettato dai dati delle gare |
| D54 | Etichetta delle risposte | "Contenuto generato con IA, da verificare sulle fonti" sotto ogni risposta | Stesso principio dei report IA (§8.5) |
| D55 | Pannello sotto 960px | Nascosto; si apre con "Mostra il ragionamento" (`aria-expanded`, `aria-controls`) e compare sopra la conversazione | Su schermi stretti due colonne non entrano |
