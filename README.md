# Monitoraggio Gare IT — Frontend

Frontend React 18 + TypeScript + Vite della web app "Monitoraggio Gare IT".
Specifica: [`HANDOFF.md`](HANDOFF.md). Prototipo di riferimento: `prototipo-riferimento.dc.html`. Scelte di realizzazione: [`DECISIONS.md`](DECISIONS.md).

## Avvio

```bash
npm install && npm run dev
```

L'app è su http://localhost:5173 e si apre su `/oggi`. L'API è simulata nel browser con MSW.

## Script

| Comando | Cosa fa |
|---|---|
| `npm run dev` | server di sviluppo |
| `npm run build` | build di produzione in `dist/` |
| `npm run lint` | ESLint |
| `npm run typecheck` | controllo dei tipi TypeScript |
| `npm test` | test unitari (Vitest) |

> README in costruzione: verrà completato a fine lavori (stati `?demo=`, collegamento all'API reale, colore primario, parti simulate).
