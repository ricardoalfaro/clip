import { put, get, del } from '@vercel/blob'
import type { ClipItem } from './types'

const INDEX_PATH = 'clips/index.json'
const MAX_ITEMS = 5
const TTL_MS = 24 * 60 * 60 * 1000

async function readIndex(): Promise<ClipItem[]> {
  try {
    const result = await get(INDEX_PATH, { access: 'private' })
    if (!result || result.statusCode !== 200) return []
    const text = await new Response(result.stream).text()
    return JSON.parse(text) as ClipItem[]
  } catch {
    return []
  }
}

async function writeIndex(items: ClipItem[]): Promise<void> {
  await put(INDEX_PATH, JSON.stringify(items), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  })
}

export async function getItems(): Promise<ClipItem[]> {
  const all = await readIndex()
  const now = Date.now()
  // Solo filtra en memoria — nunca escribe desde una lectura para evitar
  // sobreescribir el índice cuando hay escrituras concurrentes desde POST/DELETE.
  return all.filter((item) => item.expiresAt > now)
}

export async function getAllRawItems(): Promise<ClipItem[]> {
  return readIndex()
}

export async function saveItems(items: ClipItem[]): Promise<void> {
  await writeIndex(items)
}

export async function addItem(
  partial: Pick<ClipItem, 'type' | 'content' | 'blobUrl' | 'fileName' | 'fileSize' | 'mimeType'>
): Promise<ClipItem[]> {
  const now = Date.now()
  const newItem: ClipItem = {
    ...partial,
    id: crypto.randomUUID(),
    timestamp: now,
    expiresAt: now + TTL_MS,
  }
  const existing = await getItems()
  const updated = [newItem, ...existing].slice(0, MAX_ITEMS)
  await writeIndex(updated)
  return updated
}

export async function deleteItem(id: string): Promise<ClipItem[]> {
  const existing = await getItems()
  const item = existing.find((i) => i.id === id)

  if ((item?.type === 'image' || item?.type === 'file') && item.blobUrl) {
    await del(item.blobUrl).catch(() => {})
  }

  const updated = existing.filter((i) => i.id !== id)
  await writeIndex(updated)
  return updated
}

export async function findItem(id: string): Promise<ClipItem | undefined> {
  const items = await readIndex()
  return items.find((item) => item.id === id)
}

export async function clearAllItems(): Promise<void> {
  const all = await readIndex()
  const urls = all
    .filter((i) => (i.type === 'image' || i.type === 'file') && i.blobUrl)
    .map((i) => i.blobUrl!)
  if (urls.length > 0) await del(urls).catch(() => {})
  await writeIndex([])
}
