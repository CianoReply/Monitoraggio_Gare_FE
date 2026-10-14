import { describe, expect, it } from 'vitest';
import { makeReport, TODAY } from '../test/factories';
import {
  applyFieldUpdate,
  deriveReportStatus,
  fieldsByGroup,
  fieldSource,
  isDataField,
  reportFooterText,
  reviewLine,
  verifiedCountLabel,
} from './report';

describe('stato del report (§7.3)', () => {
  it('deriva assente / da verificare / verificato', () => {
    expect(deriveReportStatus(null)).toBe('absent');
    expect(deriveReportStatus(makeReport([0, 3]))).toBe('to_review');
    expect(deriveReportStatus(makeReport([]))).toBe('to_review');
    expect(deriveReportStatus(makeReport('all'))).toBe('verified');
  });

  it('diventa verificato confermando l’ultimo campo', () => {
    let r = makeReport([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(deriveReportStatus(r)).toBe('to_review');
    r = applyFieldUpdate(r, 'f11', { verification_status: 'verified' }, 'F. Ciano', TODAY);
    expect(deriveReportStatus(r)).toBe('verified');
  });

  it('una correzione imposta valore, verificato e corrected', () => {
    const r = applyFieldUpdate(makeReport(), 'f03', { value: 'Obbligatorio', verification_status: 'verified' }, 'F. Ciano', TODAY);
    const f = r.fields[2];
    expect(f).toMatchObject({ value: 'Obbligatorio', verification_status: 'verified', reviewer: 'F. Ciano', reviewed_at: TODAY, corrected: true });
    expect(reviewLine(f)).toBe('Corretto da F. Ciano · 13 ott 2026');
    expect(r.fields[1].verification_status).toBe('to_review');
  });

  it('una conferma non segna il campo come corretto', () => {
    const f = applyFieldUpdate(makeReport(), 'f01', { verification_status: 'verified' }, 'F. Ciano', TODAY).fields[0];
    expect(f.corrected).toBe(false);
    expect(reviewLine(f)).toBe('Verificato da F. Ciano · 13 ott 2026');
  });

  it('conta i verificati per gruppo', () => {
    const r = makeReport([0, 3, 7]);
    expect(verifiedCountLabel(fieldsByGroup(r, 'key_info'))).toBe('2/6 verificati');
    expect(verifiedCountLabel(fieldsByGroup(r, 'requirements'))).toBe('1/5 verificati');
  });

  it('formatta fonte e riconosce i campi data/importo', () => {
    const r = makeReport();
    expect(fieldSource(r.fields[0])).toBe('Disciplinare di gara.pdf · p. 1');
    expect(r.fields.filter(isDataField).map((f) => f.label)).toEqual([
      'Scadenza offerte',
      'Scadenza chiarimenti',
      'Importo a base d’asta',
    ]);
  });
});

describe('ReportFooter', () => {
  it('nessun report', () => {
    expect(reportFooterText(null)).toBe('Report IA non ancora generato: i dati mostrati provengono dall’avviso TED.');
  });

  it('nessun campo verificato', () => {
    expect(reportFooterText(makeReport())).toBe('Contenuto generato con IA — non ancora revisionato');
  });

  it('verifica parziale: revisione più recente + conteggio', () => {
    let r = makeReport([0, 3], 'L. Gatti', '2026-10-05');
    r = applyFieldUpdate(r, 'f02', { verification_status: 'verified' }, 'F. Ciano', TODAY);
    expect(reportFooterText(r)).toBe('Contenuto generato con IA — revisionato da F. Ciano, 13 ott 2026 · 3 di 11 campi verificati');
  });

  it('tutti i campi verificati', () => {
    expect(reportFooterText(makeReport('all', 'S. Moretti'))).toBe('Contenuto generato con IA — revisionato da S. Moretti, 13 ott 2026');
  });
});
