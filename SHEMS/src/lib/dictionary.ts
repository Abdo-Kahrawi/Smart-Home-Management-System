import { useEffect, useState } from 'react';
import { api, messageOf } from './api';

export interface DictionaryColumn {
  name: string;
  type: string;
  required: boolean;
  identity: boolean;
  defaultValue: string | null;
  description: string;
  primaryKey: boolean;
  unique: boolean;
  reference: { table: string; column: string; composite: boolean } | null;
  options: string[] | null;
  canSelect: boolean;
  canInsert: boolean;
  canUpdate: boolean;
}

export interface DictionaryTable {
  name: string;
  description: string;
  key: string[];
  checks: string[];
  canDelete: boolean;
  columns: DictionaryColumn[];
}

/** The live table definitions, read by the server from the PostgreSQL catalog. */
export function useDictionary() {
  const [tables, setTables] = useState<DictionaryTable[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    api<DictionaryTable[]>('/dictionary').then(setTables, (e) => setError(messageOf(e)));
  }, []);
  return { tables, error };
}
