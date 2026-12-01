import { describe, expect, it } from 'vitest';
import { csvCell, csvRows } from '../csv';

describe('export CSV sécurisé', () => {
  it.each(['=HYPERLINK("https://example.test")', '+SUM(1,2)', '-1+2', '@SUM(A1)', '  =1+1', '\t=1+1', '\r@SUM(A1)', '\u0000=1+1'])('neutralise une formule : %s', (value) => {
    expect(csvCell(value)).toBe(`"'${value.replace(/"/g, '""')}"`);
  });
  it('préserve les virgules, guillemets et sauts de ligne', () => {
    expect(csvCell('Client, "A"\nB')).toBe('"Client, ""A""\nB"');
  });
  it('préserve les nombres et les champs vides', () => {
    expect(csvRows([[2500, null, undefined], ['Client', '+2290140327373', 'pending']])).toBe('"2500","",""\r\n"Client","\'+2290140327373","pending"');
  });
});