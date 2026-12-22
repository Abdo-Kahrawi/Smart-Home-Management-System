import { readFileSync } from 'node:fs';

const queryFile = new URL('../database/04_sql_queries.sql', import.meta.url);

export function parseQueryCatalog(text) {
  // The final verification report repeats the 36 statements. Do not expose it
  // or any SET/DDL/DML statement as an executable query in the web interface.
  const source = text.replace(/\r\n/g, '\n').split('-- FINAL VERIFICATION (read-only):')[0];
  const entries = [...source.matchAll(/^-- Q(\d{2}) - ([^\n]+)\n((?:--[^\n]*\n)+)([\s\S]*?);(?=\n|$)/gm)];
  const queries = entries.map(([, number, title, comments, sql], index) => {
    if (Number(number) !== index + 1 || !/^(SELECT|WITH)\b/i.test(sql.trim())) {
      throw new Error('Invalid SQL query catalog');
    }
    const rows = comments.match(/^-- Expected rows: (\d+)$/m);
    if (!rows) throw new Error('Missing expected row count for Q' + number);
    return Object.freeze({ id: 'Q' + number, title: 'Q' + number + ' — ' + title,
      expectedRows: Number(rows[1]), sql: sql.trim() + ';' });
  });
  if (queries.length !== 36) throw new Error('Expected 36 SQL queries');
  return Object.freeze(queries);
}

export function loadQueryCatalog() {
  return parseQueryCatalog(readFileSync(queryFile, 'utf8'));
}
