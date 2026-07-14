import { supabase } from './supabase'

const QUEUE_KEY = 'offline_queue'

function getQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]')
  } catch {
    return []
  }
}

function saveQueue(queue) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
}

export function enqueue(operation) {
  const queue = getQueue()
  queue.push({ ...operation, id: Date.now() })
  saveQueue(queue)
}

export async function flushQueue() {
  const queue = getQueue()
  if (queue.length === 0) return

  const remaining = []
  for (const op of queue) {
    try {
      if (op.type === 'insert') {
        await supabase.from(op.table).insert(op.data)
      } else if (op.type === 'update') {
        await supabase.from(op.table).update(op.data).eq('id', op.id)
      } else if (op.type === 'delete') {
        await supabase.from(op.table).delete().eq('id', op.id)
      }
    } catch {
      remaining.push(op)
    }
  }
  saveQueue(remaining)
}

export function getQueueLength() {
  return getQueue().length
}

// Flush when coming back online
window.addEventListener('online', flushQueue)
