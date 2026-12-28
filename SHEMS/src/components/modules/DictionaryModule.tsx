import React, { useState } from 'react';
import { useDictionary } from '../../lib/dictionary';
import { inputClass, PageHeader } from '../ui/Primitives';

export function DictionaryModule() {
  const { tables, error } = useDictionary();
  const [search, setSearch] = useState('');
  const [openTable, setOpenTable] = useState<string | null>(null);

  const words = search.trim().toLowerCase();
  const matches = tables.filter((t) => !words || [t.name, t.description, ...t.columns.flatMap((c) => [c.name, c.description])].some((text) => text.toLowerCase().includes(words)));
  const columnCount = tables.reduce((sum, t) => sum + t.columns.length, 0);

  return (
    <div>
      <PageHeader title="Data dictionary" subtitle={tables.length ? `${tables.length} tables and ${columnCount} columns, read from the live database.` : 'Tables and columns, read from the live database.'} />
      <label className="block max-w-md mb-5">
        <span className="block text-sm font-medium text-slate-700 mb-1">Find a table or column</span>
        <input type="search" className={inputClass} value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      {tables.length > 0 && matches.length === 0 && <p className="text-sm text-slate-600">Nothing matches that search.</p>}

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
        {matches.map((t) => {
          const open = openTable === t.name || matches.length === 1;
          return (
            <section key={t.name}>
              <h2>
                <button type="button" aria-expanded={open} onClick={() => setOpenTable(open ? null : t.name)} className="w-full text-left px-5 py-3.5 hover:bg-slate-50 grid md:grid-cols-[15rem_1fr_auto] gap-x-4 gap-y-0.5">
                  <span className="font-mono text-sm font-medium text-slate-900">{t.name}</span>
                  <span className="font-sans text-sm font-normal text-slate-600">{t.description}</span>
                  <span className="font-sans text-xs font-normal text-slate-500 md:text-right">{t.columns.length} columns</span>
                </button>
              </h2>
              {open && (
                <div className="px-5 pb-5">
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-600">
                        <tr>{['Column', 'Type', 'Key', 'Required', 'Description'].map((h) => <th key={h} className="text-left font-medium px-3 py-2">{h}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 align-top">
                        {t.columns.map((c) => (
                          <tr key={c.name}>
                            <td className="px-3 py-2 font-mono text-xs text-slate-900 whitespace-nowrap">{c.name}</td>
                            <td className="px-3 py-2 font-mono text-xs text-slate-600 whitespace-nowrap">{c.type}</td>
                            <td className="px-3 py-2 text-xs text-slate-700 whitespace-nowrap">
                              {c.primaryKey && <div>Primary key</div>}
                              {c.unique && <div>Unique</div>}
                              {c.reference && <div>Foreign key to <button type="button" className="font-mono text-teal-700 hover:underline" onClick={() => { setSearch(''); setOpenTable(c.reference!.table); }}>{c.reference.table}</button></div>}
                            </td>
                            <td className="px-3 py-2 text-xs text-slate-700">{c.required ? 'Yes' : 'No'}</td>
                            <td className="px-3 py-2 text-slate-700 min-w-64">
                              {c.description}
                              {c.options && <span className="block text-xs text-slate-500">Allowed: {c.options.join(', ')}</span>}
                              {c.defaultValue && <span className="block text-xs text-slate-500">Default: <span className="font-mono">{c.defaultValue}</span></span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {t.checks.length > 0 && (
                    <div className="mt-3 text-xs text-slate-600">
                      <p className="font-medium">Table rules</p>
                      {t.checks.map((c) => <p key={c} className="font-mono mt-1 break-words">{c}</p>)}
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
