/**
 * Wrapper autour de Supabase avec fallback hors-ligne.
 * Toutes les écritures passent par ici.
 */
import { supabase } from './supabase'
import { enqueue } from './offline'

async function write(type, table, data, id) {
  if (!navigator.onLine) {
    enqueue({ type, table, data, id })
    return { data: { ...data, id: id || `local_${Date.now()}` }, error: null, offline: true }
  }
  if (type === 'insert') return supabase.from(table).insert(data).select().single()
  if (type === 'update') return supabase.from(table).update(data).eq('id', id).select().single()
  if (type === 'delete') return supabase.from(table).delete().eq('id', id)
}

export const db = {
  insert: (table, data) => write('insert', table, data),
  update: (table, id, data) => write('update', table, data, id),
  delete: (table, id) => write('delete', table, null, id),
  from: (table) => supabase.from(table),
}
