import { NextRequest, NextResponse } from 'next/server'
import { del } from '@vercel/blob'
import { getAllRawItems, saveItems } from '@/lib/redis'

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

  for (const item of expired) {
    if (item.type === 'image' && item.blobUrl) {
      try {
        await del(item.blobUrl)
      } catch {
        // ignore individual failures
      }
    }
  }

  await saveItems(valid)

  return NextResponse.json({ deleted: expired.length, kept: valid.length })
}
