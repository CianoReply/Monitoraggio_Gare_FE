// Le 13 gare del prototipo (array TENDERS), convertite al tipo Tender — HANDOFF.md §6.
// Le date sono scritte rispetto all'"oggi" del prototipo (13/10/2026) e vengono
// spostate sulla data corrente mantenendo gli scarti in giorni.
import type { Report, ReportField, Tender, TenderDocument } from '../../api/types';
import { addDays, daysBetween } from '../../domain/dates';
import { formatDate, formatDateTime, formatEuro } from '../../domain/format';
import { deriveReportStatus } from '../../domain/report';

export const PROTOTYPE_TODAY = '2026-10-13';
export const PLATFORM_URL = 'https://piattaforma-ente.example.it/gare';

const DOCS_STD: TenderDocument[] = [
  { name: 'Disciplinare di gara.pdf', status: 'downloaded', url: '' },
  { name: 'Capitolato tecnico.pdf', status: 'downloaded', url: '' },
  { name: 'Schema di contratto.pdf', status: 'downloaded', url: '' },
];
const TED_NOTICE: TenderDocument = { name: 'Bando di gara (avviso TED)', status: 'downloaded', url: '' };
export const documentFilePath = (id: string, index: number) => `/api/tenders/${id}/documents/${index + 1}/file`;
const unavailable = (name: string): TenderDocument => ({ name, status: 'unavailable', url: PLATFORM_URL });

/** Valori sorgente del report (report.k nel prototipo). `d` sposta una data del prototipo. */
interface ReportSeed {
  verified: number[] | 'all';
  reviewer: string | null;
  reviewed_at: string | null;
  summary: string;
  k: (d: (iso: string) => string) => {
    clar: string;
    sopr: string;
    dur: string;
    crit: string;
    iso9001: string;
    iso27001: string;
    fatt: string;
    ref: string;
    qual: string;
  };
}

type Seed = Omit<Tender, 'report' | 'report_status' | 'submission_deadline'> & { submission_deadline: string; report: ReportSeed | null };

const SEEDS: Seed[] = [
  {
    id: 't01', publication_number: '612408-2026', title: 'Servizi di sviluppo e manutenzione applicativa per il sistema informativo regionale', buyer_name: 'Regione Valdora', cpv_codes: ['72200000', '72260000'], estimated_value: 4500000, publication_date: '2026-10-13', submission_deadline: '2026-10-25T12:00', relevance_score: 5, watch_status: 'none', decision: null,
    documents: [...DOCS_STD, unavailable('Allegati tecnici e DGUE')],
    report: {
      verified: [0, 3], reviewer: 'L. Gatti', reviewed_at: '2026-10-13',
      summary: 'La Regione affida per 36 mesi lo sviluppo evolutivo e la manutenzione del sistema informativo regionale (anagrafi, tributi, sanità territoriale). L’ambito coincide con i nostri servizi di application management su stack Java e cloud ibrido. Importo e durata rendono la gara strategica; il punto da chiarire è la referenza su un sistema regionale di pari dimensione.',
      k: () => ({ clar: '2026-10-19', sopr: 'Non previsto', dur: '36 mesi + 12 opzionali', crit: 'Offerta economicamente più vantaggiosa (80 tecnica / 20 economica)', iso9001: 'Richiesta', iso27001: 'Richiesta', fatt: 'Almeno € 9.000.000 nel triennio 2023–2025', ref: 'Almeno 1 contratto di application management per una PA regionale da € 1.500.000', qual: 'Iscrizione CCIAA; assenza di cause di esclusione (artt. 94–98 D.Lgs. 36/2023)' }),
    },
  },
  {
    id: 't02', publication_number: '612977-2026', title: 'Fornitura di licenze software per la gestione documentale', buyer_name: 'Comune di Borgoleone', cpv_codes: ['48000000', '48311000'], estimated_value: 380000, publication_date: '2026-10-13', submission_deadline: '2026-10-16T13:00', relevance_score: 3, watch_status: 'none', decision: null,
    documents: [TED_NOTICE, unavailable('Documentazione di gara')], report: null,
  },
  {
    id: 't03', publication_number: '613105-2026', title: 'Servizi di cybersecurity e SOC', buyer_name: 'Azienda Sanitaria Territoriale Colli Alti', cpv_codes: ['72000000', '72590000'], estimated_value: 2100000, publication_date: '2026-10-13', submission_deadline: '2026-11-07T12:00', relevance_score: 4, watch_status: 'none', decision: null,
    documents: DOCS_STD,
    report: {
      verified: 'all', reviewer: 'S. Moretti', reviewed_at: '2026-10-13',
      summary: 'L’Azienda sanitaria cerca un fornitore per servizi gestiti di sicurezza: SOC attivo 24/7, gestione delle vulnerabilità e risposta agli incidenti per 48 mesi. È un ambito in crescita e la nostra practice security ha referenze sanitarie comparabili. I requisiti risultano soddisfatti; la valutazione premia soprattutto il modello organizzativo del SOC.',
      k: (d) => ({ clar: '2026-10-28', sopr: `Facoltativo, entro il ${formatDate(d('2026-10-23'))}`, dur: '48 mesi', crit: 'Offerta economicamente più vantaggiosa (70 / 30)', iso9001: 'Richiesta', iso27001: 'Richiesta, con estensione ISO 27017', fatt: 'Almeno € 4.000.000 nel triennio', ref: '2 servizi SOC per enti sanitari negli ultimi 3 anni', qual: 'Almeno 4 risorse con certificazione CISSP o CISM' }),
    },
  },
  {
    id: 't04', publication_number: '613342-2026', title: 'Fornitura di postazioni di lavoro e notebook per gli uffici giudiziari', buyer_name: 'Agenzia Acquisti Regione Valdora', cpv_codes: ['30213000', '30213100'], estimated_value: 1250000, publication_date: '2026-10-13', submission_deadline: '2026-10-19T12:00', relevance_score: 2, watch_status: 'none', decision: null,
    documents: [TED_NOTICE, unavailable('Documentazione di gara')], report: null,
  },
  {
    id: 't05', publication_number: '613590-2026', title: 'Servizi di connettività e rete dati per le sedi universitarie', buyer_name: 'Università degli Studi di Montecrespo', cpv_codes: ['64200000', '32420000'], estimated_value: 860000, publication_date: '2026-10-13', submission_deadline: '2026-10-31T12:00', relevance_score: 4, watch_status: 'none', decision: null,
    documents: [...DOCS_STD, unavailable('Planimetrie sedi')],
    report: {
      verified: [0], reviewer: 'A. Rinaldi', reviewed_at: '2026-10-13',
      summary: 'L’Università rinnova per 24 mesi la connettività tra 9 sedi e il data center di ateneo, inclusa la gestione della rete in fibra e del Wi-Fi. È un ambito adiacente al nostro core di networking gestito, da presidiare insieme a un partner TLC. Il report va verificato soprattutto sui requisiti di qualificazione tecnica.',
      k: (d) => ({ clar: '2026-10-24', sopr: `Obbligatorio, ${formatDate(d('2026-10-21'))}`, dur: '24 mesi', crit: 'Offerta economicamente più vantaggiosa (70 / 30)', iso9001: 'Richiesta', iso27001: 'Non richiesta', fatt: 'Almeno € 1.500.000 nel triennio', ref: 'Servizi di rete per almeno 2 enti con 5 o più sedi', qual: 'Autorizzazione generale MIMIT per servizi di comunicazione elettronica' }),
    },
  },
  {
    id: 't06', publication_number: '613811-2026', title: 'Fornitura di sistemi di videoconferenza per le aule consiliari', buyer_name: 'Città Metropolitana di Portalba', cpv_codes: ['32400000', '32322000'], estimated_value: 145000, publication_date: '2026-10-13', submission_deadline: '2026-11-03T12:00', relevance_score: 1, watch_status: 'none', decision: null,
    documents: [TED_NOTICE], report: null,
  },

  // In osservazione
  {
    id: 't07', publication_number: '588214-2026', title: 'Migrazione in cloud dei servizi applicativi e gestione dell’infrastruttura', buyer_name: 'Provincia di Serravento', cpv_codes: ['72500000', '72222300'], estimated_value: 3200000, publication_date: '2026-09-24', submission_deadline: '2026-10-15T13:00', relevance_score: 5, watch_status: 'candidate', watched_at: '2026-09-28', decision: null,
    documents: DOCS_STD,
    report: {
      verified: 'all', reviewer: 'M. Ferri', reviewed_at: '2026-10-01',
      summary: 'La Provincia vuole migrare 40 applicativi su cloud qualificato e affidare la gestione dell’infrastruttura per 36 mesi. È pienamente nel nostro perimetro: migrazione, FinOps e gestione operativa. Tutti i requisiti risultano soddisfatti; resta da chiudere l’offerta economica prima della scadenza.',
      k: () => ({ clar: '2026-10-05', sopr: 'Non previsto', dur: '36 mesi', crit: 'Offerta economicamente più vantaggiosa (80 / 20)', iso9001: 'Richiesta', iso27001: 'Richiesta', fatt: 'Almeno € 6.000.000 nel triennio', ref: '1 migrazione cloud per una PA con almeno 30 applicativi', qual: 'Servizi cloud qualificati ACN' }),
    },
  },
  {
    id: 't08', publication_number: '595730-2026', title: 'Piattaforma di interoperabilità e API gateway per i servizi al cittadino', buyer_name: 'Comune di Lagonero', cpv_codes: ['72230000'], estimated_value: 690000, publication_date: '2026-09-30', submission_deadline: '2026-10-20T12:00', relevance_score: 4, watch_status: 'watching', watched_at: '2026-10-02', decision: null,
    documents: DOCS_STD,
    report: {
      verified: [0, 3], reviewer: 'L. Gatti', reviewed_at: '2026-10-05',
      summary: 'Il Comune realizza una piattaforma di interoperabilità conforme alle linee guida PDND, con API gateway e catalogo dei servizi al cittadino. Il progetto è piccolo ma replicabile in altri comuni del territorio. Da verificare il requisito sulle referenze PDND e il peso del criterio tecnico.',
      k: () => ({ clar: '2026-10-12', sopr: 'Non previsto', dur: '18 mesi', crit: 'Offerta economicamente più vantaggiosa (75 / 25)', iso9001: 'Richiesta', iso27001: 'Preferenziale (punteggio tecnico)', fatt: 'Almeno € 1.000.000 nel triennio', ref: '1 progetto di integrazione PDND completato', qual: 'Iscrizione CCIAA nel settore informatico' }),
    },
  },
  {
    id: 't09', publication_number: '598041-2026', title: 'Servizi di data management e business intelligence per il controllo di gestione', buyer_name: 'Azienda Ospedaliera San Teodoro', cpv_codes: ['72300000', '48600000'], estimated_value: 1480000, publication_date: '2026-10-02', submission_deadline: '2026-11-12T12:00', relevance_score: 4, watch_status: 'to_deepen', watched_at: '2026-10-06',
    decision: { status: 'deepened', reason: 'Ambito BI coerente con la nostra offerta; da valutare la capacità di staffing su progetti sanitari.', decided_at: '2026-10-08', decided_by: 'A. Rinaldi' },
    documents: DOCS_STD,
    report: {
      verified: 'all', reviewer: 'A. Rinaldi', reviewed_at: '2026-10-07',
      summary: 'L’Azienda ospedaliera cerca un partner per costruire il data warehouse aziendale e i cruscotti di controllo di gestione, con 36 mesi di servizi di data management. L’ambito BI è coerente con la nostra offerta; la scelta dipende dalla disponibilità di figure con esperienza su flussi sanitari.',
      k: () => ({ clar: '2026-10-30', sopr: 'Non previsto', dur: '36 mesi', crit: 'Offerta economicamente più vantaggiosa (70 / 30)', iso9001: 'Richiesta', iso27001: 'Richiesta', fatt: 'Almeno € 2.500.000 nel triennio', ref: '2 progetti BI in ambito sanitario', qual: 'Conformità al trattamento di dati sanitari (GDPR art. 9)' }),
    },
  },
  {
    id: 't10', publication_number: '602266-2026', title: 'Fornitura e manutenzione di software gestionale per il protocollo informatico', buyer_name: 'Consorzio di Bonifica Pianura Est', cpv_codes: ['48000000', '72261000'], estimated_value: 210000, publication_date: '2026-10-07', submission_deadline: '2026-11-04T12:00', relevance_score: 3, watch_status: 'watching', watched_at: '2026-10-09', decision: null,
    documents: DOCS_STD.slice(0, 2),
    report: {
      verified: [], reviewer: null, reviewed_at: null,
      summary: 'Il Consorzio sostituisce il software di protocollo informatico e chiede 48 mesi di manutenzione. Importo contenuto ma il prodotto è già nel nostro catalogo e richiede poca personalizzazione. Il report non è ancora stato verificato.',
      k: () => ({ clar: '2026-10-27', sopr: 'Non previsto', dur: '48 mesi', crit: 'Minor prezzo', iso9001: 'Non richiesta', iso27001: 'Non richiesta', fatt: 'Nessun minimo indicato', ref: '3 installazioni in enti pubblici', qual: 'Conformità alle Linee guida AgID sul documento informatico' }),
    },
  },

  // Storico
  {
    id: 't11', publication_number: '571902-2026', title: 'Servizi di help desk e assistenza utenti di secondo livello', buyer_name: 'Comune di Ripafonda', cpv_codes: ['72253000'], estimated_value: 95000, publication_date: '2026-09-18', submission_deadline: '2026-10-09T12:00', relevance_score: 2, watch_status: 'discarded',
    decision: { status: 'discarded', reason: 'Scartata per importo non rilevante: sotto la soglia minima di € 250.000 fissata per le nuove gare.', decided_at: '2026-09-22', decided_by: 'M. Ferri' },
    documents: [TED_NOTICE], report: null,
  },
  {
    id: 't12', publication_number: '549318-2026', title: 'Sviluppo del portale regionale dei servizi turistici', buyer_name: 'Regione Valdora', cpv_codes: ['72413000', '72212000'], estimated_value: 540000, publication_date: '2026-09-01', submission_deadline: '2026-10-06T12:00', relevance_score: 3, watch_status: 'none', watched_at: '2026-09-04',
    decision: { status: 'monitored', reason: 'Interessante, ma la referenza nel settore turistico va coperta con un partner: seguiamo l’esito dell’aggiudicazione.', decided_at: '2026-09-15', decided_by: 'L. Gatti' },
    documents: DOCS_STD,
    report: {
      verified: 'all', reviewer: 'L. Gatti', reviewed_at: '2026-09-10',
      summary: 'La Regione rifà il portale dei servizi turistici con prenotazioni integrate e app mobile. Tecnicamente è nel nostro perimetro, ma la gara richiede una referenza specifica nel settore turistico che oggi non abbiamo.',
      k: () => ({ clar: '2026-09-25', sopr: 'Non previsto', dur: '24 mesi', crit: 'Offerta economicamente più vantaggiosa (80 / 20)', iso9001: 'Richiesta', iso27001: 'Non richiesta', fatt: 'Almeno € 1.000.000 nel triennio', ref: '1 portale turistico pubblico negli ultimi 3 anni', qual: 'Iscrizione CCIAA' }),
    },
  },
  {
    id: 't13', publication_number: '530775-2026', title: 'Licenze e servizi di manutenzione per sistemi ERP', buyer_name: 'Autorità Portuale del Mar di Levante', cpv_codes: ['48400000', '72267000'], estimated_value: 1900000, publication_date: '2026-08-20', submission_deadline: '2026-09-30T12:00', relevance_score: 4, watch_status: 'none', watched_at: '2026-08-24',
    decision: { status: 'candidate', reason: 'Allineata alla nostra offerta ERP: referenze e ISO 27001 disponibili. Offerta presentata il 29 settembre.', decided_at: '2026-09-12', decided_by: 'S. Moretti' },
    documents: DOCS_STD,
    report: {
      verified: 'all', reviewer: 'S. Moretti', reviewed_at: '2026-09-02',
      summary: 'L’Autorità portuale rinnova licenze e manutenzione del sistema ERP per 48 mesi, con evolutive su contabilità e acquisti. È allineata alla nostra offerta ERP e tutti i requisiti risultano soddisfatti.',
      k: () => ({ clar: '2026-09-16', sopr: 'Non previsto', dur: '48 mesi', crit: 'Offerta economicamente più vantaggiosa (70 / 30)', iso9001: 'Richiesta', iso27001: 'Richiesta', fatt: 'Almeno € 3.000.000 nel triennio', ref: '2 progetti ERP per enti pubblici economici', qual: 'Partner certificato del produttore ERP' }),
    },
  },
];

/** Espansione delle 11 voci del report (fieldsFor() del prototipo). */
function expandReport(t: Seed, seed: ReportSeed, d: (iso: string) => string): Report {
  const k = seed.k(d);
  const defs: [ReportField['group'], string, string, string, number][] = [
    ['key_info', 'Scadenza offerte', formatDateTime(t.submission_deadline), 'Disciplinare di gara.pdf', 4],
    ['key_info', 'Scadenza chiarimenti', `${formatDate(d(k.clar))}, ore 12:00`, 'Disciplinare di gara.pdf', 5],
    ['key_info', 'Sopralluogo', k.sopr, 'Disciplinare di gara.pdf', 6],
    ['key_info', 'Importo a base d’asta', `${formatEuro(t.estimated_value)} IVA esclusa`, 'Disciplinare di gara.pdf', 3],
    ['key_info', 'Durata del contratto', k.dur, 'Schema di contratto.pdf', 2],
    ['key_info', 'Criterio di aggiudicazione', k.crit, 'Disciplinare di gara.pdf', 18],
    ['requirements', 'ISO 9001', k.iso9001, 'Disciplinare di gara.pdf', 11],
    ['requirements', 'ISO 27001', k.iso27001, 'Disciplinare di gara.pdf', 11],
    ['requirements', 'Fatturato minimo', k.fatt, 'Disciplinare di gara.pdf', 10],
    ['requirements', 'Referenze', k.ref, 'Disciplinare di gara.pdf', 10],
    ['requirements', 'Requisiti di qualificazione', k.qual, 'Disciplinare di gara.pdf', 9],
  ];
  return {
    summary: seed.summary,
    fields: defs.map(([group, label, value, source_doc, source_page], i) => {
      const ok = seed.verified === 'all' || seed.verified.includes(i);
      return {
        id: `f${String(i + 1).padStart(2, '0')}`,
        group,
        label,
        value,
        source_doc,
        source_page,
        verification_status: ok ? 'verified' : 'to_review',
        reviewer: ok ? seed.reviewer : null,
        reviewed_at: ok && seed.reviewed_at ? d(seed.reviewed_at) : null,
        corrected: false,
      };
    }),
  };
}

/** Costruisce le 13 gare con le date spostate su `today`. */
export function buildTenders(today: string): Tender[] {
  const offset = daysBetween(PROTOTYPE_TODAY, today);
  const d = (iso: string) => addDays(iso, offset);
  return SEEDS.map((s) => {
    const shifted: Seed = {
      ...s,
      publication_date: d(s.publication_date),
      submission_deadline: d(s.submission_deadline),
      watched_at: s.watched_at ? d(s.watched_at) : null,
      decision: s.decision ? { ...s.decision, decided_at: d(s.decision.decided_at) } : null,
      documents: s.documents.map((doc, i) => ({ ...doc, file_url: doc.status === 'downloaded' ? documentFilePath(s.id, i) : null })),
    };
    const report = s.report ? expandReport(shifted, s.report, d) : null;
    const { report: _seed, ...rest } = shifted;
    void _seed;
    return { ...rest, report, report_status: deriveReportStatus(report) };
  });
}
