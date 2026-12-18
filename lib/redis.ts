import { Redis } from '@upstash/redis'
import type { ClipItem } from './types'

export const redis = Redis.fromEnv()

const ITEMS_KEY = 'clip:items'
const MAX_ITEMS = 5
const TTL_MS = 24 * 60 * 60 * 1000

export async function getItems(): Promise<ClipItem[]> {
  const data = await redis.get<ClipItem[]>(ITEMS_KEY)
  if (!data) return []
  const now = Date.now()
  return data.filter((item) => item.expiresAt > now)
}

export async function getAllRawItems(): Promise<ClipItem[]> {
  return (await redis.get<ClipItem[]>(ITEMS_KEY)) ?? []
}

export async function saveItems(items: ClipItem[]): Promise<void> {
  await redis.set(ITEMS_KEY, items)
}

export async function addItem(
  partial: Pick<ClipItem, 'type' | 'content' | 'blobUrl'>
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
  await saveItems(updated)
  return updated
}

export async function deleteItem(id: string): Promise<ClipItem[]> {
  const existing = await getItems()
  const updated = existing.filter((item) => item.id !== id)
  await saveItems(updated)
  return updated
}

export async function findItem(id: string): Promise<ClipItem | undefined> {
  const items = await getItems()
  return items.find((item) => item.id === id)
}
