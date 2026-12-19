import { NextRequest, NextResponse } from 'next/server'
import { del } from '@vercel/blob'
import { getAllRawItems, saveItems } from '@/lib/blob-store'

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const all = await getAllRawItems()
  const now = Date.now()
  const expired = all.filter((item) => item.expiresAt <= now)
  const valid = all.filter((item) => item.expiresAt > now)

  const urlsToDelete = expired.filter((i) => (i.type === 'image' || i.type === 'file') && i.blobUrl).map((i) => i.blobUrl!)
  if (urlsToDelete.length > 0) {
    await del(urlsToDelete).catch(() => {})
  }

  await saveItems(valid)

  return NextResponse.json({ deleted: expired.length, kept: valid.length })
}
