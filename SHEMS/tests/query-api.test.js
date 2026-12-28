import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { loadQueryCatalog, parseQueryCatalog } from '../server/query-catalog.js';
import { createApp } from '../server/app.js';

test('loads exactly Q01-Q36 from the delivered SQL file', () => {
  const queries = loadQueryCatalog();
  assert.equal(queries.length, 36);
  for (let i = 0; i < queries.length; i++) {
    assert.equal(queries[i].id, 'Q' + String(i + 1).padStart(2, '0'));
    assert.match(queries[i].sql, /^(SELECT|WITH)\b/i);
    assert.equal(queries[i].sql.endsWith(';'), true);
    assert.equal(Number.isInteger(queries[i].expectedRows), true);
  }
  assert.equal(queries[0].expectedRows, 7);
  assert.equal(queries[35].expectedRows, 4);
  assert.throws(() => parseQueryCatalog('-- Q01 - Bad\n-- Expected rows: 1\nDROP TABLE device;'));
});

test('API lists queries, executes only catalog entries and rejects invalid IDs', async () => {
  const queries = loadQueryCatalog();
  const executed = [];
  const allow = (_req, _res, next) => next();
  assert.throws(() => createApp({ executeQuery: async () => [], queries }), /access guards/);
  const app = createApp({ requireUser: allow, requireQueryAccess: allow, executeQuery: async sql => {
    executed.push(sql);
    return [{ ok: true }];
  }, queries });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const listResponse = await fetch(base + '/api/queries');
    assert.equal(listResponse.status, 200);
    assert.equal((await listResponse.json()).length, 36);
    for (const i of [0, 35]) {
      const r = await fetch(base + '/api/queries/' + i);
      assert.equal(r.status, 200);
      assert.deepEqual(await r.json(), [{ ok: true }]);
      assert.equal(executed.at(-1), queries[i].sql);
    }
    for (const id of ['36', '-1', 'abc', '1.7', 'SELECT%201']) {
      assert.equal((await fetch(base + '/api/queries/' + id)).status, 404);
    }
    assert.equal(executed.length, 2);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
