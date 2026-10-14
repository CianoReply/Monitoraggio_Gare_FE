# Monitoraggio Gare IT — Specifica di realizzazione

> **Per Claude Code.** Questo documento e il file `prototipo-riferimento.dc.html` (nella stessa cartella) descrivono un prototipo già approvato. Il compito è **realizzarlo come applicazione frontend di produzione**, fedele al prototipo per layout, stile, testi e comportamento.
>
> - **In caso di dubbio su un valore visivo** (colori, spaziature, raggi, dimensioni dei font, durate delle animazioni): vale il CSS nel blocco `<style>` di `prototipo-riferimento.dc.html`. Copia i valori esatti, non arrotondarli.
> - **In caso di dubbio su un comportamento**: vale la logica nella classe `Component` (metodo `renderVals()` e `decorate()`) dello stesso file.
> - **In caso di dubbio su un testo**: vale il markup del prototipo. Tutta l'interfaccia è in italiano.
> - Il file `.dc.html` usa un runtime proprietario del canvas (`<x-dc>`, `<sc-for>`, `<sc-if>`, `{{segnaposto}}`): **non va eseguito né replicato**, serve solo come riferimento leggibile. Va tradotto in componenti del framework scelto.
> - È un MVP: **non aggiungere funzionalità non descritte qui.**

---

## 1. Contesto del prodotto

Web app interna che monitora ogni giorno le gare d'appalto pubblicate su **TED (Tenders Electronic Daily)** con ente appaltante italiano e ambito IT (CPV `72*`, `48*`, `302*`, `324*`, `642*`).

Utenti: **management aziendale, non tecnico**. Devono capire in pochi secondi cosa è uscito oggi, cosa stanno seguendo e cosa hanno deciso in passato.

Tre qualità da preservare: **chiarezza** (si capisce subito cosa è successo oggi), **continuità** (gare seguite e decisioni sempre accessibili), **fluidità** (navigazione immediata, micro-animazioni discrete).

L'app **non** deve sembrare una dashboard di KPI: si apre sulla sezione "Oggi".

---

## 2. Stack

| Ambito | Scelta |
|---|---|
| Framework | **React 18 + TypeScript + Vite** |
| Routing | React Router 6 |
| Stato server | TanStack Query (cache, loading/error per sezione) |
| Stile | CSS Modules + variabili CSS globali (token al §4). **Nessuna libreria UI** (no MUI, no Tailwind preset, no shadcn): l'aspetto è su misura |
| Icone | SVG inline a tratto (stroke 1.8, `currentColor`), come nel prototipo. Va bene `lucide-react` se le icone coincidono visivamente |
| Font | Google Fonts: **Nunito** (400–800) e **Ubuntu** (400, 500) |
| Mock API | **MSW (Mock Service Worker)** con le fixture del §6, latenza simulata 400–700 ms |
| Test | Vitest + Testing Library per la logica (filtri, lane, stato report, ricerca) |

> Se il team usa un altro framework (Vue, Angular…), mantieni identici struttura dei componenti, token, testi e regole; cambia solo l'implementazione.

---

## 3. Struttura del progetto

```
src/
  app/            App.tsx, router.tsx, providers.tsx
  api/            client.ts, endpoints.ts, types.ts
  mocks/          handlers.ts, fixtures/tenders.ts, browser.ts
  domain/         dates.ts, format.ts, urgency.ts, report.ts, search.ts, watchlist.ts, history.ts
  styles/         tokens.css, global.css, animations.css
  components/
    AppHeader/  MonitoringStatusBar/  MainTabs/  GlobalSearch/
    TenderCard/  TenderGrid/  RelevanceScore/  StatusBadge/
    FilterChips/  StateMessage/  SkeletonCard/  Toast/
    DailyDigestHeader/  DigestSummary/
    WatchlistSection/  WatchlistLane/  WatchMarkControl/  ViewToggle/
    DeadlineCalendar/  CalendarMonth/  CalendarWeekList/
    DecisionHistoryList/  DecisionHistoryItem/  DecisionTimeline/  HistoryFilters/
    TenderDetailPanel/  VerificationField/  DocumentList/  DecisionMenu/  ReportFooter/
  pages/          TodayPage.tsx, WatchlistPage.tsx, HistoryPage.tsx, SearchResultsPage.tsx
```

Tutta la logica di dominio (soglie di urgenza, raggruppamento in lane, derivazione dello stato report, filtri, ricerca) va in `src/domain/` come **funzioni pure testate**, non dentro i componenti.

---

## 4. Design token

Da mettere in `src/styles/tokens.css` come variabili su `:root`.

### Colori

| Token | Valore | Uso |
|---|---|---|
| `--bg` | `#FAFAF8` | fondo pagina e header |
| `--surface` | `#FFFFFF` | card, pannelli |
| `--surface-muted` | `#F2F2EE` | lane della pipeline, footer report |
| `--surface-sunken` | `#EFEFEA` | fondo dei tab e dei toggle |
| `--text` | `#17181A` | testo principale |
| `--text-2` | `#6B7280` | testo secondario, metadati |
| `--text-3` | `#4B5563` | testo secondario più contrastato |
| `--border` | `#EAEAE4` | bordo card |
| `--border-strong` | `#E2E2DC` | bordo controlli (input, chip, bottoni ghost) |
| `--border-hover` | `#D9D9D2` | bordo card in hover |
| `--primary` | **`#1F4FD1` ⚠ segnaposto** | Blu Reply: **sostituire con l'esadecimale ufficiale del brand**. Usato con parsimonia: azione principale, tab attivo, focus, giorno corrente nel calendario |
| `--primary-soft` | `color-mix(in srgb, var(--primary) 10%, white)` | sfondi tenui del primario |

Stati (sempre **fondo + testo**, mai solo colore):

| Stato | Fondo | Testo | Forma del marcatore |
|---|---|---|---|
| Verde (Verificato, Candidata, Scaricato) | `#E6F2EA` | `#1C6640` | cerchio pieno |
| Ambra (Da verificare, Monitorata, In osservazione, entro 7 gg) | `#FBF0DA` | `#875000` | rombo (o cerchio mezzo pieno per "Da verificare") |
| Rosso (≤ 3 giorni, scaduta) | `#FBE8E5` | `#A3241A` | triangolo |
| Grigio (assente, neutro, > 7 gg) | `#F0F1F3` | `#4B5563` | cerchio tratteggiato / trattino / croce |
| Blu (Approfondita, Da approfondire) | `--primary-soft` | `--primary` | cerchio mezzo pieno |

Le forme dei marcatori sono definite nel prototipo come `::before` delle classi `.i-ok`, `.i-pending`, `.i-none`, `.i-warn`, `.i-clock`, `.i-cal`, `.i-x`: replicale esattamente in `StatusBadge`.

### Tipografia

- **Nunito**: tutta la UI (titoli, testi, etichette, bottoni).
- **Ubuntu** con `font-variant-numeric: tabular-nums`: numeri TED, codici CPV, importi, date, orari, conteggi, riferimenti ai documenti. Crea una classe/utility `.data` (nel prototipo si chiama `.mono`).

| Elemento | Dimensione / peso |
|---|---|
| Titolo pagina | 30px / 800, letter-spacing −0.015em (26px sotto 760px) |
| Frase di riepilogo "Oggi" | 22px / 600, con i numeri in 800 (19px sotto 760px) |
| Titolo sezione (dettaglio, calendario) | 20px / 800 |
| Titolo nel pannello dettaglio | 25px / 800 |
| Titolo card | 17px / 700 (16px nella variante watchlist), **max 2 righe** con line-clamp |
| Sintesi esecutiva | 18px, line-height 1.7 — è l'elemento più leggibile del dettaglio |
| Corpo | 15px, line-height 1.5 |
| Metadati, badge, etichette | 12–13px |

### Forme, ombre, spaziature

- Raggi: card **20px**, card watchlist 20px, lane e calendario **24px**, campi di verifica 16px, bottoni **14px**, chip e tab **999px**.
- Ombra card: `0 1px 2px rgba(23,24,26,.03)`; in hover `0 10px 28px -16px rgba(23,24,26,.22)` + `translateY(-2px)`. Nessuna ombra pesante.
- Contenitore: `max-width: 1280px`, padding laterale 32px (16px sotto 760px). Desktop di riferimento: 1440px.
- Gap griglia card 20px; padding card 22px (18px watchlist).
- Controlli interattivi alti **almeno 44px** (bottoni principali, chip 40px, segmentati 38px).

### Vietato

Gradienti invadenti, glassmorphism, icone 3D, illustrazioni AI, ombre pesanti, colori saturi, emoji, "corporate blu scuro", card con bordo sinistro colorato.

---

## 5. Navigazione e routing

| Rotta | Contenuto |
|---|---|
| `/` | redirect a `/oggi` |
| `/oggi` | Resoconto di oggi |
| `/osservazione` | Gare in osservazione (vista pipeline) |
| `/osservazione/calendario` | Calendario scadenze (`?vista=mese` o `?vista=settimane`, `&mese=2026-10`) |
| `/storico` | Storico decisioni (filtri nella query string) |
| `/cerca?q=…` | Risultati della ricerca globale |
| `…/gara/:id` | Dettaglio come **pannello laterale sopra la lista corrente** (es. `/oggi/gara/t01`). La lista resta visibile sotto. Aprendo l'URL diretto, il pannello si apre sopra la sezione indicata |

**Header (`AppHeader`)**, fisso in alto (`position: sticky`), fondo `--bg`, bordo inferiore `#ECECE7`:

- Sinistra: marchio (quadrato 36px, raggio 12px, `--primary`, icona radar bianca) + "Monitoraggio Gare IT" (16px/800) e sotto **`MonitoringStatusBar`** (12px).
- Centro: **`MainTabs`**, segmentato a pillola largo 540px con 3 tab uguali: "Oggi", "In osservazione", "Storico decisioni", ciascuno con un piccolo conteggio in Ubuntu. Un indicatore bianco scorre sotto il tab attivo con `transform: translateX(n × 100%)`, **230ms `cubic-bezier(.2,.7,.2,1)`**. Tab attivo: testo `--primary`, `aria-current="page"`.
- Destra: **`GlobalSearch`**, input a pillola alto 44px, max 320px, placeholder "Cerca gara, ente, CPV o n. TED", icona lente a sinistra, bottone × per svuotare quando c'è testo.
- Sotto 1180px i tab vanno a capo a tutta larghezza; sotto 760px i conteggi dei tab spariscono.

**`MonitoringStatusBar`** — tre stati:

| Stato | Testo | Pallino |
|---|---|---|
| ok | "Ultimo aggiornamento: oggi alle 06:12" | verde, cerchio |
| in corso | "Aggiornamento in corso…" | ambra, pulsante (opacità) |
| fallito | "Monitoraggio fallito alle 06:00" | rosso, **quadrato** (forma diversa), testo rosso |

L'orario viene dall'API (`GET /monitoring/status`).

**Ricerca globale**: mentre la query non è vuota, il contenuto della sezione viene sostituito dai risultati (i tab restano visibili). Cliccare un tab o "Chiudi ricerca" svuota la query. Debounce 200ms.

---

## 6. Modello dati e API

### Tipi (`src/api/types.ts`)

```ts
export type ReportStatus = 'absent' | 'to_review' | 'verified';
export type WatchStatus = 'none' | 'watching' | 'to_deepen' | 'candidate' | 'discarded';
export type DecisionStatus = 'discarded' | 'monitored' | 'deepened' | 'candidate';
export type VerificationStatus = 'to_review' | 'verified';

export interface Tender {
  id: string;
  publication_number: string;      // es. "612408-2026"
  title: string;
  buyer_name: string;
  cpv_codes: string[];
  estimated_value: number;         // euro
  publication_date: string;        // ISO date
  submission_deadline: string;     // ISO datetime, es. "2026-10-25T12:00"
  relevance_score: 1 | 2 | 3 | 4 | 5;
  report_status: ReportStatus;
  watch_status: WatchStatus;
  watched_at?: string | null;      // data di aggiunta in osservazione
  decision: Decision | null;
  documents: TenderDocument[];
  report: Report | null;
}

export interface Decision {
  status: DecisionStatus;
  reason: string;
  decided_at: string;
  decided_by: string;
}

export interface TenderDocument {
  name: string;
  status: 'downloaded' | 'unavailable';
  url: string;                     // per 'unavailable': link alla piattaforma dell'ente
}

export interface Report {
  summary: string;                 // sintesi esecutiva, 3–5 righe
  fields: ReportField[];
}

export interface ReportField {
  id: string;
  group: 'key_info' | 'requirements';
  label: string;
  value: string;
  source_doc: string;
  source_page: number;
  verification_status: VerificationStatus;
  reviewer: string | null;
  reviewed_at: string | null;
  corrected?: boolean;             // true se il valore è stato corretto dal revisore
}
```

> `group` e `id` su `ReportField` e `watched_at` su `Tender` sono aggiunte rispetto allo schema originale: servono a raggruppare i campi nel dettaglio e a mostrare la data di aggiunta e la timeline.

### Endpoint (mockati con MSW)

| Metodo | Endpoint | Uso |
|---|---|---|
| GET | `/api/monitoring/status` | `{ state: 'ok'|'running'|'failed', last_run_at, next_run_at }` |
| GET | `/api/tenders?published=today` | gare di oggi |
| GET | `/api/tenders?watch=active` | gare in osservazione: `watch_status` ∈ `watching`, `to_deepen`, `candidate`, `discarded` ("Da scartare" resta in pipeline finché non viene rimossa) e scadenza non passata |
| GET | `/api/tenders?decided=true` | gare con decisione |
| GET | `/api/tenders/:id` | dettaglio completo |
| GET | `/api/search?q=` | ricerca |
| PUT | `/api/tenders/:id/watch` | `{ watch_status }` — aggiunge, contrassegna o rimuove (`none`) |
| POST | `/api/tenders/:id/decision` | `{ status, reason? }` |
| PATCH | `/api/tenders/:id/report/fields/:fieldId` | `{ verification_status: 'verified' }` oppure `{ value, verification_status: 'verified' }` (correzione) |

Le mutazioni usano **aggiornamento ottimistico** (TanStack Query) e mostrano un `Toast`. Il mock tiene lo stato in memoria per la sessione.

Per demo e test, il mock deve poter forzare per ogni sezione gli stati **caricamento infinito / lista vuota / errore 500** tramite query string, es. `?demo=vuoto`, `?demo=errore`, `?demo=caricamento`.

### Fixture

Copia le **13 gare** dell'array `TENDERS` nel `<script>` di `prototipo-riferimento.dc.html` in `src/mocks/fixtures/tenders.ts`, convertendole al tipo `Tender`:

- `t01`–`t06`: pubblicate oggi.
- `t07`–`t10`: in osservazione (`t09` ha anche una decisione "Approfondita").
- `t11`–`t13`: solo storico.

Nel prototipo i campi del report sono generati da `report.k` tramite `fieldsFor()`: nelle fixture vanno **espansi** in `report.fields` con le stesse 11 voci, fonti e pagine (vedi §8.5). Gli indici in `report.verified` indicano quali campi partono già verificati, con `reviewer` e `reviewed_at` del report.

Data "oggi" nel prototipo: **13/10/2026**. Nell'app reale si usa la data corrente. Nel mock, sposta le date delle fixture in modo relativo a oggi (mantenendo gli scarti in giorni), così urgenze e calendario restano significativi.

---

## 7. Regole di dominio (`src/domain/`)

### 7.1 Formattazione

- Date: `13 ott 2026` (giorno, mese abbreviato minuscolo, anno). Con orario: `25 ott 2026, ore 12:00`. Data estesa: `Martedì 13 ottobre 2026`.
- Importi: `€ 4.500.000` (separatore migliaia punto, nessun decimale).
- Usa `Intl` con locale `it-IT` dove produce esattamente questi formati; altrimenti formattatori dedicati.

### 7.2 Urgenza della scadenza (`daysLeft` = giorni di calendario da oggi alla scadenza)

| Condizione | Etichetta | Colore / forma |
|---|---|---|
| `< 0` | "Scaduta" | rosso / triangolo |
| `0` | "Scade oggi" | rosso / triangolo |
| `1` | "Scade domani" | rosso / triangolo |
| `2–3` | "Scade tra N giorni" | rosso / triangolo |
| `4–7` | "Scade tra N giorni" | ambra / rombo |
| `> 7` | "Scade tra N giorni" | grigio / trattino |

### 7.3 Stato del report (derivato)

- Nessun report → **assente** ("Report assente", grigio, cerchio tratteggiato).
- Tutti i campi `verified` → **verificato** ("Report verificato", verde).
- Altrimenti → **da verificare** ("Report da verificare", ambra).

Lo stato si ricalcola dopo ogni conferma/correzione: confermando l'ultimo campo, il badge diventa verde **anche sulle card** (transizione colore 260ms).

### 7.4 Rilevanza

5 barrette verticali (5×14px, raggio 3px, gap 3px): piene `#2B2F36`, vuote `#E6E6E0`, seguite da `N/5` in Ubuntu. `aria-label="Rilevanza N su 5"`. "Rilevante" = punteggio ≥ 4.

---

## 8. Schermate

### 8.1 Oggi — `TodayPage`

1. **`DailyDigestHeader`**: data estesa (Ubuntu, 13px, grigio) · "Resoconto di oggi" · "Nuove gare TED pubblicate oggi con ambito IT".
2. **`DigestSummary`**: una **frase**, non card KPI:
   > Oggi sono uscite **6 nuove gare**, di cui **3 rilevanti** e **2 in scadenza entro 7 giorni**.

   Le tre parti in grassetto sono bottoni inline sottolineati (bordo inferiore 2px) che applicano il filtro corrispondente. "in scadenza" è in rosso.
3. **`FilterChips`** (selezione singola), ciascuno con conteggio:
   - **Tutte**
   - **Rilevanti**: punteggio ≥ 4
   - **Nuove oggi**: non ancora in osservazione e senza decisione
   - **In scadenza**: 0–7 giorni
   - **Da verificare**: report da verificare

   Chip attivo: fondo `#17181A`, testo bianco.
4. **`TenderGrid`**: `grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr))`, gap 20px (3 colonne a 1440px).
5. Filtro senza risultati: "Nessuna gara corrisponde a questo filtro" + "Tra le gare di oggi nessuna rientra in “{filtro}”." + bottone "Mostra tutte".

**`TenderCard`** (dall'alto):

- badge urgenza a sinistra, `RelevanceScore` a destra;
- titolo (2 righe max);
- ente con icona edificio (13px grigio);
- separatore sottile, poi griglia a 2 colonne: "Importo stimato" / "Scadenza offerte" (etichetta 12px, valore Ubuntu 15px);
- badge stato report;
- bottoni: **"Apri dettaglio"** (primario) e **"Tieni d'occhio"** (ghost con icona occhio). Quando la gara è seguita diventa "In osservazione" con fondo ambra e `aria-pressed="true"`.

CPV e numero TED **non** compaiono sulla card. Prop suggerite: `tender`, `variant: 'default' | 'watchlist' | 'search'`, `onOpen`, `onToggleWatch`, `onMark`, `onRemove`, `animationIndex`.

### 8.2 In osservazione — `WatchlistPage`

- Titolo "Gare in osservazione", sottotitolo "Opportunità seguite dal team".
- A destra `ViewToggle`: "Pipeline" | "Calendario scadenze".
- **Filtri** (chip a selezione multipla, combinati in AND), ciascuno con conteggio:
  - "Scadenza entro 7 giorni"
  - "Punteggio 4–5"
  - "Importo oltre € 1 M"
  - "Report verificato"
  - "Report da verificare"
- **Pipeline** in 3 lane (`WatchlistLane`), griglia `repeat(auto-fit, minmax(min(340px,100%),1fr))`. Fondo lane `#F2F2EE`, raggio 24px. Intestazione con forma colorata, titolo, descrizione e conteggio in un cerchio bianco. In ogni lane le card sono ordinate per scadenza crescente:

| Lane | Regola | Descrizione | Messaggio se vuota |
|---|---|---|---|
| **Scadenza imminente** (rosso, triangolo) | `daysLeft ≤ 7` | Offerte da presentare entro 7 giorni | Nessuna scadenza nei prossimi 7 giorni. |
| **Da approfondire** (blu, cerchio mezzo pieno) | `> 7` e report verificato | Report verificato, valutazione in corso | Nessuna gara in questa fase. |
| **In attesa di verifica** (ambra, rombo) | `> 7` e report non verificato | Report da completare o verificare | Tutti i report sono verificati. |

  Con filtri attivi, il messaggio di lane vuota diventa "Nessuna gara con i filtri attivi."

- **Card variante watchlist**: come la card standard, più:
  - "In osservazione dal {data}";
  - l'etichetta "Contrassegna come" con il controllo segmentato `WatchMarkControl`: **Da approfondire** (blu) · **Candidata** (verde) · **Da scartare** (grigio). Ricliccare il segmento attivo riporta a `watching`;
  - in fondo: "Apri dettaglio" + "Rimuovi dall'osservazione" (bottone quiet).
- "Tieni d'occhio" da Oggi/Ricerca/Dettaglio aggiunge la gara con `watched_at` = oggi; Toast "Aggiunta a “In osservazione”" / "Rimossa da “In osservazione”".

### 8.3 Calendario scadenze — `DeadlineCalendar`

Mostra le scadenze delle gare in osservazione, in una card bianca con raggio 24px.

- **Barra superiore**:
  - frecce ‹ › (bottoni icona 44px, `aria-label` "Periodo precedente" / "Periodo successivo") con il titolo del mese ("Ottobre 2026");
  - legenda: "Entro 3 giorni" rosso/triangolo · "Entro 7 giorni" ambra/rombo · "Oltre 7 giorni" grigio/trattino;
  - toggle "Mese" | "Lista settimanale".
- **Vista mese** (`CalendarMonth`):
  - griglia 7 colonne, settimane da lunedì (Lun…Dom);
  - celle alte min 112px, raggio 14px, fondo `#FAFAF8`; i giorni fuori mese senza fondo e con numero chiaro;
  - il giorno di oggi ha un bordo interno `--primary` di 1.5px.
- **Evento**: è un bottone colorato per urgenza, con forma marcatore. Contiene:
  - titolo abbreviato (max ~44 caratteri + "…", 2 righe);
  - ente;
  - "ore HH:MM" in Ubuntu.

  Click → apre il dettaglio. `aria-label` completo con titolo, ente e scadenza. Sotto 760px restano visibili solo i titoli.
- **Lista settimanale** (`CalendarWeekList`):
  - solo le scadenze future, raggruppate per settimana con intestazioni "Questa settimana · 12 – 18 ott", "Prossima settimana · …", "Tra N settimane · …";
  - ogni riga mostra: giorno grande in Ubuntu e giorno abbreviato, titolo, ente, badge urgenza, "ore HH:MM".

### 8.4 Storico decisioni — `HistoryPage`

- Titolo "Storico decisioni", sottotitolo "Gare valutate e relativi esiti". "Azzera filtri" compare a destra quando c'è almeno un filtro attivo.
- **`HistoryFilters`**: 6 `<select>` etichettati, in griglia `repeat(auto-fill, minmax(min(170px,100%),1fr))`:

| Filtro | Opzioni |
|---|---|
| Periodo | Tutto, Ultimi 30 giorni, Ultimi 90 giorni |
| Esito | Tutti, Scartata, Monitorata, Approfondita, Candidata |
| Ente | Tutti + enti presenti nello storico, in ordine alfabetico |
| CPV | Tutti, 72 · Servizi IT, 48 · Software, 302 · Hardware, 324 · Reti e AV, 642 · Telecomunicazioni (corrispondenza per prefisso su uno qualsiasi dei CPV) |
| Importo | Tutti, Fino a € 250.000, € 250.000 – 1 M, Oltre € 1 M |
| Punteggio | Tutti, 4–5, 3, 1–2 |

- **`DecisionHistoryList`**: voci ordinate per data di decisione decrescente. Ogni voce (`DecisionHistoryItem`) mostra:
  - badge esito + "Decisa il {data} da {nome}";
  - titolo;
  - ente · importo;
  - motivazione tra virgolette “…” (oppure "Nessuna motivazione registrata" in corsivo grigio);
  - a destra due bottoni: **"Timeline"** (ghost, `aria-expanded`, diventa "Chiudi timeline") e **"Dettaglio storico"** (quiet, apre il pannello).
- Esiti:

| Esito | Colore | Forma |
|---|---|---|
| Scartata | grigio | croce |
| Monitorata | ambra | rombo |
| Approfondita | blu | cerchio mezzo pieno |
| Candidata | verde | cerchio pieno |

- **`DecisionTimeline`** (una aperta alla volta): 4 passi orizzontali (vanno a capo su schermi stretti):
  1. "Pubblicazione su TED" — data · n. TED.
  2. "Aggiunta in osservazione" — data. Se mai seguita: "Non aggiunta in osservazione" / "Decisione presa dal resoconto giornaliero" (passo attenuato).
  3. "Report verificato" — data · da {revisore}. Varianti attenuate: "Verifica report in corso — N di 11 campi verificati" oppure "Verifica report — Report non disponibile".
  4. "Decisione: {esito}" — data · da {nome}. Pallino quadrato `--primary`.
- Nessun risultato con i filtri: "Nessuna decisione con questi filtri" + "Prova ad ampliare il periodo o a rimuovere un filtro." + "Azzera filtri".

### 8.5 Dettaglio gara — `TenderDetailPanel`

Pannello laterale da destra:

- larghezza `min(800px, 94vw)`, altezza piena, raggio `24px 0 0 24px`, fondo `--bg`, scroll interno;
- sotto, un velo `rgba(23,24,26,.26)` cliccabile per chiudere (deve essere un `<button aria-label="Chiudi dettaglio">`);
- si chiude anche con **Esc**; il focus va al pannello all'apertura, resta intrappolato al suo interno e torna al bottone d'origine alla chiusura.

**Intestazione** (fondo bianco):

- ente con icona e bottone chiudi;
- titolo 25px/800;
- metadati: "N. TED {numero}" · "CPV {codici}" · "Pubblicata il {data}" · link **"Apri su TED ↗"** (`https://ted.europa.eu/it/notice/-/detail/{publication_number}`, nuova scheda);
- azioni:
  - **"Tieni d'occhio"** (toggle, ghost);
  - **"Contrassegna decisione ▾"** (primario): apre `DecisionMenu` con 4 voci, ciascuna con badge + descrizione:
    - Scartata — "Non partecipiamo"
    - Monitorata — "Seguiamo l'esito senza investire"
    - Approfondita — "Analisi di dettaglio in corso o conclusa"
    - Candidata — "Prepariamo l'offerta"

    Scegliere una voce registra la decisione (data oggi, utente corrente) e mostra il Toast "Decisione registrata: {esito} · visibile in Storico decisioni". La voce attuale è evidenziata.
  - **"Condividi"**: copia negli appunti l'URL interno del dettaglio e mostra il Toast "Link alla gara copiato negli appunti".
- Se c'è una decisione: riga con badge esito e "Decisa il {data} da {nome} — {motivazione}".

**Corpo**, in quest'ordine:

1. **Sintesi esecutiva**: badge stato report a destra del titolo; testo 18px in una card bianca. Senza report, al suo posto un riquadro tratteggiato: "Report non ancora disponibile: i documenti di gara non sono stati scaricati, quindi la sintesi e i requisiti verranno generati appena accessibili. Qui sotto trovi i dati principali dell'avviso TED."
2. **Informazioni chiave**: conteggio "N/6 verificati". 6 `VerificationField` in griglia `repeat(auto-fill, minmax(min(320px,100%),1fr))`:
   - Scadenza offerte — Disciplinare p. 4
   - Scadenza chiarimenti — p. 5
   - Sopralluogo — p. 6
   - Importo a base d'asta — p. 3
   - Durata del contratto — Schema di contratto p. 2
   - Criterio di aggiudicazione — Disciplinare p. 18

   Senza report: tre box con i dati dell'avviso TED (Scadenza offerte, Importo stimato, Rilevanza), con la fonte "avviso TED" e nessuna azione di verifica.
3. **Requisiti e certificazioni** (solo con report), conteggio "N/5 verificati":
   - ISO 9001 — p. 11
   - ISO 27001 — p. 11
   - Fatturato minimo — p. 10
   - Referenze — p. 10
   - Requisiti di qualificazione — p. 9
4. **Documenti di gara** (`DocumentList`), conteggio "N/M scaricati". Ogni riga mostra:
   - icona documento;
   - nome in Ubuntu;
   - badge "Scaricato" (verde) o "Non accessibile" (grigio, cerchio tratteggiato);
   - per i non accessibili, il link "Piattaforma dell'ente ↗".
5. **`ReportFooter`** (obbligatorio), riquadro grigio con icona info:
   - tutti i campi verificati: "Contenuto generato con IA — revisionato da {nome}, {data}" (revisore e data della revisione più recente);
   - verifica parziale: lo stesso testo + " · N di 11 campi verificati";
   - nessun campo verificato: "Contenuto generato con IA — non ancora revisionato";
   - nessun report: "Report IA non ancora generato: i dati mostrati provengono dall'avviso TED."

**`VerificationField`**:

- intestazione: etichetta (12px maiuscolo, grigio) + badge "Da verificare" (ambra, cerchio mezzo pieno) o "Verificato" (verde, cerchio pieno);
- valore (15px; in Ubuntu se data o importo);
- fonte: "{documento} · p. {pagina}" (Ubuntu 12px con icona documento);
- se presente, in verde: "Verificato da {nome} · {data}" oppure "Corretto da {nome} · {data}";
- azioni:
  - **"Conferma campo"** (verde tenue), solo se da verificare: imposta verificato, revisore = utente corrente, data = oggi;
  - **"Correggi"**: trasforma il valore in un input precompilato con "Salva correzione" (primario) e "Annulla". Salvare imposta il nuovo valore come verificato e `corrected: true`, poi mostra il Toast "Correzione salvata".
- bordo `#F0DDB4` quando da verificare.

Prop suggerite: `field`, `onConfirm`, `onCorrect(value)`, `canReview` (in futuro dipenderà dai permessi; per ora sempre `true`).

### 8.6 Ricerca — `SearchResultsPage`

- Intestazione:
  - occhiello "Ricerca in Oggi, In osservazione e Storico decisioni";
  - titolo: Risultati per “{query}”;
  - conteggio in Ubuntu ("1 gara trovata" / "N gare trovate");
  - bottone "Chiudi ricerca".
- Card standard con in più l'indicazione della sezione: "Oggi", "In osservazione", "Storico · {esito}" o "Archivio".
- **Regola di ricerca (mock)**: la query va divisa in parole; **tutte** devono comparire (senza distinzione di maiuscole e accenti) nell'unione di titolo, ente, CPV, numero TED, sezione ed etichetta dello stato report.
- **Nessun risultato**:
  - "Nessuna gara trovata per ‘{query}’. Prova a rimuovere un filtro.";
  - sotto: "Puoi cercare per parole del titolo, nome dell'ente, codice CPV (es. 72200000) o numero di pubblicazione TED.";
  - bottone "Torna alla sezione".

---

## 9. Stati di caricamento, vuoto ed errore (ogni sezione)

Componente unico **`StateMessage`** (`variant: 'empty' | 'error'`):

- card bianca con bordo tratteggiato (errore: bordo pieno `#F2D1CB`, fondo `#FFFBFA`);
- icona in un quadrato 52px con raggio 16px;
- titolo 20px/800, descrizione grigia, eventuale bottone;
- l'errore ha `role="alert"`.

| Sezione | Caricamento | Vuoto | Errore |
|---|---|---|---|
| Oggi | skeleton: frase, 4 chip, 6 `SkeletonCard` | "Nessuna nuova gara pubblicata oggi." / "Il prossimo monitoraggio è previsto alle 06:00. Nel frattempo puoi seguire le gare già in osservazione." + "Vai a In osservazione" | "Monitoraggio fallito alle 06:00." / "Non è stato possibile scaricare le nuove pubblicazioni da TED. Le gare in osservazione e lo storico restano disponibili." + **"Riprova"** (primario, icona refresh) |
| In osservazione | 3 lane con 2 skeleton card ciascuna | "Nessuna gara in osservazione" / "Usa “Tieni d'occhio” su una gara del resoconto di oggi per seguirla qui, insieme alle sue scadenze." + "Vai al resoconto di oggi" | "Impossibile caricare le gare in osservazione." / "Il servizio non ha risposto. I dati non sono andati persi." + "Riprova" |
| Storico | 3 righe skeleton | "Nessuna decisione registrata" / "Quando il team contrassegna una gara come scartata, monitorata, approfondita o candidata, la decisione compare qui con data e motivazione." | "Impossibile caricare lo storico decisioni." / "Riprova tra qualche istante." + "Riprova" |

Orari ("06:00") e testi dipendenti dai dati vengono dall'endpoint di stato. Gli skeleton hanno uno shimmer leggero: gradiente `#EFEFEA → #F7F7F3 → #EFEFEA`, 1.4s ease-in-out infinito. Durante il caricamento i conteggi dei tab mostrano "–".

---

## 10. Micro-animazioni (`animations.css`)

| Momento | Animazione |
|---|---|
| Indicatore tab | `transform` 230ms `cubic-bezier(.2,.7,.2,1)` |
| Ingresso sezione | fade + translateY 6px, 260ms ease-out |
| Ingresso card / righe storico | fade + translateY 8px, 320ms `cubic-bezier(.2,.7,.2,1)`, **stagger 45ms** (max 8 elementi, poi tutti insieme). Usa `animation-fill-mode: backwards` (non `both`), altrimenti l'hover non funziona |
| Hover card | translateY −2px, bordo più scuro, ombra tenue, 220ms ease-out. Nessuno scale |
| Apertura dettaglio | slide da destra 32px + fade, 300ms; velo in fade 220ms |
| Menu decisione | fade + translateY −4px + scale .98, 180ms |
| Cambio stato badge | `background-color` e `color` 260ms ease-out |
| Toast | in basso al centro, fondo `#17181A`, slide-up 240ms, chiusura automatica dopo 2,6s |
| Chip, bottoni, toggle | transizione colori 200ms |

Nessuna durata sopra 350ms e nessuna animazione che ritardi la lettura. Con **`prefers-reduced-motion: reduce`** tutte le animazioni e transizioni vanno a ~1ms e l'hover non sposta le card.

---

## 11. Accessibilità (WCAG 2.1 AA)

- Solo elementi nativi: `<button>`, `<a href>`, `<input>` con `<label>`, `<select>` con `<label>`. **Mai** `onClick` su `<div>` o `<span>`.
- Gli stati non sono mai comunicati solo dal colore: etichetta testuale + forma del marcatore.
- Contrasto testo ≥ 4.5:1 (i valori del §4 rispettano questa soglia: non schiarire i grigi).
- `aria-pressed` su chip, toggle e segmentati; `aria-current="page"` sul tab attivo; `aria-expanded` su "Timeline" e "Contrassegna decisione"; `aria-label` sui bottoni con sola icona; `role="status"` su `MonitoringStatusBar` e Toast; `aria-busy` sugli skeleton; `aria-live="polite"` sui risultati di ricerca.
- Focus visibile: `outline 2px var(--primary)`, offset 2px. Gli input hanno anche un anello `0 0 0 4px` al 14% del primario.
- Il pannello di dettaglio si comporta come dialog: focus trap, Esc chiude, il focus torna all'elemento d'origine.
- Tutta la UI deve essere usabile da tastiera.

---

## 12. Responsive

- **Desktop 1440px** è il riferimento: 3 colonne di card e 3 lane affiancate.
- **Tablet (768–1180px)**: i tab vanno a capo a tutta larghezza; la griglia scende a 2 colonne; le lane vanno a capo.
- **Sotto 760px**:
  - padding 16px; titoli più piccoli; niente conteggi nei tab;
  - pannello dettaglio a quasi tutta larghezza, padding 20px;
  - celle del calendario alte 76px, con solo i titoli degli eventi;
  - le voci dello storico vanno su una sola colonna.
- Nessuno scroll orizzontale della pagina.

---

## 13. Fuori scope / cosa è simulato

- **Non** implementare: autenticazione, gestione utenti e permessi, notifiche, export, modifica della motivazione delle decisioni, commenti, dashboard di metriche. Mantieni però un hook `useCurrentUser()` che per ora restituisce `{ name: 'F. Ciano' }`: il nome serve come revisore e decisore.
- Il **link "Apri su TED"** usa numeri fittizi: nel mock porterà a pagine inesistenti, ed è accettabile.
- La **piattaforma dell'ente** nei documenti è un URL d'esempio (`https://piattaforma-ente.example.it/gare`).
- **Blu Reply**: `#1F4FD1` è un segnaposto da sostituire con il valore ufficiale.
- Nel prototipo, gli stati demo (caricamento/vuoto/errore) si attivavano da un pannello del canvas: nell'app si ottengono con il parametro `?demo=` del mock (§6). Il pannello non va replicato nell'interfaccia.

---

## 14. Ordine di lavoro consigliato

1. Setup Vite + TS + React Router + TanStack Query + MSW; font e `tokens.css`.
2. `src/domain/` con test unitari:
   - formattazione;
   - urgenza;
   - stato report derivato;
   - filtri Oggi, filtri e lane della watchlist, filtri dello storico;
   - ricerca;
   - raggruppamento settimanale del calendario.
3. Fixture + handler MSW (incluso `?demo=`).
4. Componenti base: `StatusBadge`, `RelevanceScore`, `FilterChips`, `ViewToggle`, `StateMessage`, `SkeletonCard`, `Toast`.
5. `AppHeader` (`MainTabs`, `GlobalSearch`, `MonitoringStatusBar`) e routing.
6. `TenderCard` + `TodayPage`.
7. `WatchlistPage` (lane, contrassegni) + `DeadlineCalendar`.
8. `HistoryPage` (filtri, timeline).
9. `TenderDetailPanel` (`VerificationField`, `DecisionMenu`, `DocumentList`, `ReportFooter`) con mutazioni ottimistiche.
10. `SearchResultsPage`.
11. Animazioni, reduced-motion, verifica di accessibilità e responsive.

## 15. Criteri di accettazione

- [ ] L'app si apre su `/oggi` con frase di riepilogo, 5 filtri e 6 card in 3 colonne a 1440px.
- [ ] Le card mostrano solo: urgenza, rilevanza, titolo (2 righe), ente, importo, scadenza, stato report e i due bottoni. Niente CPV né numero TED.
- [ ] "Tieni d'occhio" sposta la gara nella lane corretta di "In osservazione" con la data di oggi; il conteggio del tab si aggiorna.
- [ ] I contrassegni Da approfondire / Candidata / Da scartare funzionano come toggle.
- [ ] Il calendario mostra le scadenze in vista mese e lista settimanale, con i colori di urgenza corretti; cliccando un evento si apre il dettaglio.
- [ ] Lo storico filtra con i 6 filtri combinati, mostra la motivazione e apre la timeline a 4 passi.
- [ ] Il dettaglio si apre come pannello sopra la lista, con URL condivisibile, Esc e focus trap.
- [ ] Confermando o correggendo tutti i campi, il report diventa "verificato" ovunque e il footer mostra revisore e data.
- [ ] Una decisione presa dal dettaglio compare subito in Storico.
- [ ] La ricerca "cybersecurity Lombardia" mostra il messaggio di nessun risultato; "SOC", "72200000" e "612408" trovano le gare attese.
- [ ] Ogni sezione mostra correttamente caricamento, vuoto ed errore (`?demo=…`), e "Riprova" ricarica i dati.
- [ ] Nunito per la UI, Ubuntu con cifre tabellari per i dati tecnici.
- [ ] Le animazioni rispettano le durate del §10 e si disattivano con reduced-motion.
- [ ] Nessuno scroll orizzontale a 768px e a 390px.
- [ ] Nessun problema di accessibilità segnalato da axe sulle 5 schermate.
- [ ] Test unitari verdi per `src/domain/`.
