import { NextResponse } from 'next/server'
import { list } from '@vercel/blob'

const TOTAL_BYTES = 1 * 1024 * 1024 * 1024 // 1 GB Hobby plan

export async function GET() {
  try {
    let usedBytes = 0
    let cursor: string | undefined
    do {
      const result = await list({ cursor, limit: 1000 })
      for (const blob of result.blobs) {
        usedBytes += blob.size
      }
      cursor = result.hasMore ? result.cursor : undefined
    } while (cursor)
    return NextResponse.json({ usedBytes, totalBytes: TOTAL_BYTES })
  } catch {
    return NextResponse.json({ usedBytes: 0, totalBytes: TOTAL_BYTES })
  }
}
