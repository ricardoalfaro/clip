import { NextRequest, NextResponse } from 'next/server'
import { get } from '@vercel/blob'

// Proxy autenticado para imágenes y archivos privados en Vercel Blob.
// El middleware ya verifica la cookie antes de llegar aquí.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const encoded = searchParams.get('u')
  if (!encoded) {
    return new NextResponse('Parámetro u requerido', { status: 400 })
  }

  let blobUrl: string
  try {
    blobUrl = decodeURIComponent(encoded)
  } catch {
    return new NextResponse('URL inválida', { status: 400 })
  }

  const result = await get(blobUrl, { access: 'private' })
  if (!result || result.statusCode !== 200) {
    return new NextResponse('No encontrado', { status: 404 })
  }

  const headers: Record<string, string> = {
    'content-type': result.blob.contentType,
    'cache-control': 'private, max-age=3600',
  }

  const dl = searchParams.get('dl')
  if (dl) {
    headers['content-disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(dl)}`
  }

  return new NextResponse(result.stream, { headers })
}
