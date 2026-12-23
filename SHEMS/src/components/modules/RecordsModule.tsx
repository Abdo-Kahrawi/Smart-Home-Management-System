import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { api, messageOf } from '../../lib/api';
import { DictionaryColumn, useDictionary } from '../../lib/dictionary';
import { Button, ConfirmDialog, inputClass, Modal, PageHeader, Panel } from '../ui/Primitives';

type Cell = string | number | boolean | null;
type Row = Record<string, Cell>;
interface Page {
  rows: Row[];
  total: number;
  pageSize: number;
  sql: string;
}

const GUIDE = [
  ['SELECT', 'Reads rows', 'Choosing a table below, and every page you open.'],
  ['INSERT', 'Adds a row', 'The Add row button.'],
  ['UPDATE', 'Changes a row', 'The pencil on a row.'],
  ['DELETE', 'Removes a row', 'The bin on a row.'],
];

const text = (value: Cell | undefined) => (value === null || value === undefined ? '' : String(value));

export function RecordsModule() {
  const { saveRecords, sqlLog, notify, selectedHome } = useShems();
  const { tables, error } = useDictionary();
  const [name, setName] = useState('room');
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<Page | null>(null);
  const [form, setForm] = useState<{ row: Row | null; values: Record<string, string> } | null>(null);
  const [linked, setLinked] = useState<Record<string, { value: string; label: string }[]>>({});
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);

  const table = tables.find((t) => t.name === name);
  const columns = table?.columns.filter((c) => c.canSelect) ?? [];
  const canInsert = table?.columns.some((c) => c.canInsert) ?? false;
  const canUpdate = table?.columns.some((c) => c.canUpdate && !c.primaryKey) ?? false;

  const load = useCallback(async () => {
    try {
      return await api<Page>(`/records/${name}?offset=${offset}`);
    } catch (e) {
      notify(messageOf(e), 'error');
      return null;
    }
  }, [name, offset, notify]);

  useEffect(() => {
    let current = true;
    setPage(null);
    void load().then((next) => { if (current) setPage(next); });
    return () => { current = false; };
  }, [load]);

  const editable = (c: DictionaryColumn, adding: boolean) => (adding ? c.canInsert && !c.identity : c.canUpdate && !c.primaryKey);

  const openForm = (row: Row | null) => {
    if (!table) return;
    const fields = table.columns.filter((c) => editable(c, !row));
    setForm({ row, values: Object.fromEntries(fields.map((c) => [c.name, row ? text(row[c.name]) : ''])) });
    setLinked({});
    // Suggest existing rows for foreign keys, so nobody has to remember id numbers.
    for (const c of fields) {
      if (!c.reference) continue;
      const { table: target, column } = c.reference;
      api<Page>(`/records/${target}`).then(({ rows }) => {
        const label = tables.find((t) => t.name === target)?.columns.find((x) => /name|label|email|title/.test(x.name) && x.canSelect)?.name;
        const seen = new Map(rows.map((r) => [text(r[column]), label ? text(r[label]) : '']));
        setLinked((prev) => ({ ...prev, [c.name]: Array.from(seen, ([value, l]) => ({ value, label: l })) }));
      }).catch(() => undefined); // The field still accepts a typed value.
    }
  };

  const keyOf = (row: Row) => Object.fromEntries((table?.key ?? []).map((k) => [k, row[k]]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !table) return;
    // Send only what was filled in or changed, so database defaults still apply.
    const values = Object.fromEntries(Object.entries(form.values).filter(([k, v]) => (form.row ? v !== text(form.row[k]) : v !== '')).map(([k, v]) => [k, v === '' ? null : v]));
    if (!Object.keys(values).length) {
      notify('Nothing was changed.', 'info');
      return;
    }
    setBusy(true);
    const saved = form.row
      ? await saveRecords(`Edit ${name}`, [{ type: 'update', table: name, key: keyOf(form.row), values }], 'Row updated.')
      : await saveRecords(`Add ${name}`, [{ type: 'insert', table: name, values }], 'Row added.');
    setBusy(false);
    if (!saved) return;
    setForm(null);
    setPage(await load());
  };

  const remove = async () => {
    const row = deleting;
    setDeleting(null);
    if (row && await saveRecords(`Delete ${name}`, [{ type: 'delete', table: name, key: keyOf(row) }], 'Row deleted.')) setPage(await load());
  };

  const input = (c: DictionaryColumn) => {
    const value = form!.values[c.name];
    const change = (next: string) => setForm((f) => f && { ...f, values: { ...f.values, [c.name]: next } });
    const needed = c.required && !c.defaultValue;
    const options = c.type === 'boolean' ? ['true', 'false'] : c.options;
    if (options) {
      return (
        <select className={inputClass} required={needed} value={value} onChange={(e) => change(e.target.value)}>
          <option value="">{needed ? 'Choose' : c.defaultValue ? 'Default' : 'Empty'}</option>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      );
    }
    return (
      <>
        <input className={inputClass} required={needed} type={c.type === 'date' ? 'date' : 'text'} list={linked[c.name] ? `list-${c.name}` : undefined} value={value} onChange={(e) => change(e.target.value)} />
        {linked[c.name] && <datalist id={`list-${c.name}`}>{linked[c.name].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</datalist>}
      </>
    );
  };

  return (
    <div>
      <PageHeader title="Data manager" subtitle={`Read and change any table your role can reach. Changes are recorded in the audit log of ${selectedHome.name}.`} />

      <dl className="grid sm:grid-cols-2 xl:grid-cols-4 gap-x-8 gap-y-4 mb-7">
        {GUIDE.map(([word, does, where]) => (
          <div key={word}>
            <dt className="text-sm text-slate-900"><span className="font-mono font-semibold text-teal-700">{word}</span> {does.toLowerCase()}</dt>
            <dd className="text-sm text-slate-600">{where}</dd>
          </div>
        ))}
      </dl>

      {error && <p role="alert" className="mb-4 text-sm text-rose-600">{error}</p>}

      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <label className="block w-full sm:w-72">
          <span className="block text-sm font-medium text-slate-700 mb-1">Table</span>
          <select className={`${inputClass} font-mono`} value={name} onChange={(e) => { setName(e.target.value); setOffset(0); }}>
            {tables.map((t) => <option key={t.name}>{t.name}</option>)}
          </select>
        </label>
        {canInsert && <Button variant="primary" onClick={() => openForm(null)}><Plus className="w-4 h-4" />Add row</Button>}
      </div>
      {table && (
        <p className="text-sm text-slate-600 mb-3">
          {table.description}
          {!canInsert && !canUpdate && !table.canDelete ? ' Read only: the system maintains this table.' : !table.canDelete ? ' Rows are kept for history and cannot be deleted.' : ''}
        </p>
      )}

      <Panel noPadding className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                {columns.map((c) => <th key={c.name} title={c.description} className="text-left font-mono font-medium px-3 py-2.5 whitespace-nowrap">{c.name}</th>)}
                <th className="sticky right-0 bg-slate-50 px-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {page?.rows.map((row) => {
                const id = (table?.key ?? []).map((k) => text(row[k])).join('-');
                return (
                  <tr key={id}>
                    {columns.map((c) => (
                      <td key={c.name} title={text(row[c.name])} className="px-3 py-2 max-w-64 truncate text-slate-800">{row[c.name] === null ? <span className="text-slate-400">NULL</span> : text(row[c.name])}</td>
                    ))}
                    <td className="sticky right-0 bg-white px-2 whitespace-nowrap text-right">
                      {canUpdate && <button type="button" aria-label={`Edit row ${id}`} onClick={() => openForm(row)} className="p-2 text-slate-500 hover:text-teal-700"><Pencil className="w-4 h-4" /></button>}
                      {table?.canDelete && <button type="button" aria-label={`Delete row ${id}`} onClick={() => setDeleting(row)} className="p-2 text-slate-500 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {page && page.rows.length === 0 && <p className="p-5 text-sm text-slate-600">No rows here that your role can see.</p>}
        {page && page.total > 0 && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 text-sm text-slate-600">
            <span className="tabular-nums">{offset + 1} to {offset + page.rows.length} of {page.total}</span>
            {page.total > page.pageSize && (
              <span className="flex gap-2">
                <Button size="sm" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - page.pageSize))}>Previous</Button>
                <Button size="sm" disabled={offset + page.pageSize >= page.total} onClick={() => setOffset(offset + page.pageSize)}>Next</Button>
              </span>
            )}
          </div>
        )}
      </Panel>

      <h2 className="text-base font-semibold text-slate-900 mb-2">SQL that ran</h2>
      {page && <pre className="text-xs font-mono whitespace-pre-wrap break-words bg-rail text-rail-text rounded-lg p-4 mb-3">{page.sql}</pre>}
      {sqlLog.length === 0 ? <p className="text-sm text-slate-600">Changes you make on any page appear here with their INSERT, UPDATE and DELETE statements.</p> : (
        <div className="space-y-2">
          {sqlLog.map((entry, i) => (
            <details key={entry.id} open={i === 0} className="bg-white border border-slate-200 rounded-lg px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-slate-900">{entry.action} <span className="font-normal text-slate-500 tabular-nums">{entry.time}</span></summary>
              {entry.statements.map((s, x) => (
                <div key={x} className="mt-3">
                  <pre className="text-xs font-mono whitespace-pre-wrap break-words text-slate-800">{s.sql}</pre>
                  <p className="text-xs text-slate-500 mt-1 break-words">{s.params.length > 0 && `Values: ${s.params.map((p, n) => `$${n + 1} = ${p ?? 'NULL'}`).join(', ')}. `}{s.rows} row(s)</p>
                </div>
              ))}
            </details>
          ))}
        </div>
      )}

      <Modal open={form !== null} onClose={() => setForm(null)} title={form?.row ? `Edit row in ${name}` : `Add row to ${name}`} maxWidth="max-w-2xl">
        {form && table && (
          <form onSubmit={submit}>
            <div className="grid sm:grid-cols-2 gap-4">
              {table.columns.filter((c) => c.name in form.values).map((c) => (
                <label key={c.name} className="block">
                  <span className="block text-sm font-mono text-slate-800 mb-1">{c.name}{c.required && !c.defaultValue && <span className="text-rose-600"> *</span>}</span>
                  {input(c)}
                  <span className="block text-xs text-slate-500 mt-1">{c.description}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button onClick={() => setForm(null)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={busy}>{form.row ? 'Save changes' : 'Add row'}</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this row?"
        message={deleting && table ? `${name}: ${table.key.map((k) => `${k} = ${text(deleting[k])}`).join(', ')}. This cannot be undone.` : ''}
        confirmLabel="Delete row"
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={() => void remove()}
      />
    </div>
  );
}
