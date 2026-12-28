// Writes database/DATA_DICTIONARY.md from the live catalog, so the document cannot drift from the schema.
import { writeFileSync } from 'node:fs';
import pg from 'pg';
import { prepareAppDatabase } from './app-database.js';
import { appDatabase, databaseConfig } from './config.js';
import { loadCatalog } from './records.js';

const cell = text => String(text ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(r => `| ${r.join(' | ')} |`).join('\n');

await prepareAppDatabase();
const db = new pg.Client({ ...databaseConfig, database: appDatabase });
await db.connect();
try {
  const tables = [...(await loadCatalog(db)).values()];
  const security = (await db.query(`
    SELECT c.relname AS table_name, obj_description(c.oid) AS table_note, a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type, a.attnotnull AS required, col_description(c.oid, a.attnum) AS note
    FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid
    WHERE c.relnamespace = 'security'::regnamespace AND c.relkind = 'r' AND a.attnum > 0 AND NOT a.attisdropped ORDER BY 1, a.attnum`)).rows;
  const columns = tables.flatMap(t => t.columns);
  const out = ['# SHEMS data dictionary', '',
    `${tables.length} tables and ${columns.length} columns. Generated from PostgreSQL with \`npm run dictionary\`; edit the descriptions in [08_data_dictionary.sql](08_data_dictionary.sql), not here.`, '',
    'PK = primary key, FK = foreign key, UQ = unique.', '', '## Tables', '',
    table(['Table', 'Description', 'Columns'], tables.map(t => [`[${t.name}](#${t.name})`, cell(t.description), t.columns.length]))];
  for (const t of tables) {
    out.push('', `## ${t.name}`, '', t.description, '', table(['Column', 'Type', 'Key', 'Required', 'Default', 'Description'], t.columns.map(c => [
      `\`${c.name}\``, cell(c.type),
      [c.primaryKey && 'PK', c.unique && 'UQ', c.reference && `FK to ${c.reference.table}.${c.reference.column}`].filter(Boolean).join(', '),
      c.required ? 'Yes' : 'No', c.identity ? 'Generated' : c.defaultValue ? `\`${cell(c.defaultValue)}\`` : '',
      cell(c.description) + (c.options ? ` Allowed: ${cell(c.options.join(', '))}.` : ''),
    ])));
    if (t.checks.length) out.push('', 'Rules:', '', ...t.checks.map(c => `- \`${c}\``));
  }
  out.push('', '## Security schema', '', 'Sign-in tables added by [07_authentication_access_control.sql](07_authentication_access_control.sql). They exist only in the application database and are not part of the ERD.');
  for (const name of new Set(security.map(r => r.table_name))) {
    const rows = security.filter(r => r.table_name === name);
    out.push('', `### security.${name}`, '', ...(rows[0].table_note ? [rows[0].table_note, ''] : []),
      table(['Column', 'Type', 'Required', 'Description'], rows.map(r => [`\`${r.name}\``, r.type, r.required ? 'Yes' : 'No', cell(r.note)])));
  }
  writeFileSync(new URL('../database/DATA_DICTIONARY.md', import.meta.url), out.join('\n') + '\n');
  console.log(`Wrote database/DATA_DICTIONARY.md: ${tables.length} tables, ${columns.length} columns, ${columns.filter(c => !c.description).length} without a description.`);
} finally {
  await db.end();
}
