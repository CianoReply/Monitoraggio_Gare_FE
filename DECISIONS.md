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
