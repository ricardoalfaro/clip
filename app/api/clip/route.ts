import { NextRequest, NextResponse } from 'next/server'
import { put } from '@vercel/blob'
import { addItem, clearAllItems, deleteItem, getItems } from '@/lib/blob-store'
import type { ClipItem } from '@/lib/types'

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_FILE_BYTES = 50 * 1024 * 1024

// Las imágenes y archivos son blobs privados; el navegador los accede a través del proxy autenticado.
function toClientItems(items: ClipItem[]): ClipItem[] {
  return items.map((item) => {
    if (item.type === 'image' && item.blobUrl) {
      const base = `/api/clip/file?u=${encodeURIComponent(item.blobUrl)}`
      const url = item.fileName ? `${base}&dl=${encodeURIComponent(item.fileName)}` : base
      return { ...item, blobUrl: url }
    }
    if (item.type === 'file' && item.blobUrl) {
      const base = `/api/clip/file?u=${encodeURIComponent(item.blobUrl)}`
      const url = item.fileName ? `${base}&dl=${encodeURIComponent(item.fileName)}` : base
      return { ...item, blobUrl: url }
    }
    return item
  })
}

export async function GET() {
  const items = await getItems()
  return NextResponse.json(toClientItems(items))
}

export async function POST(request: NextRequest) {
  const form = await request.formData()
  const type = form.get('type') as string

  if (type === 'text') {
    const content = form.get('content') as string
    if (!content?.trim()) {
      return NextResponse.json({ error: 'Contenido vacío' }, { status: 400 })
    }
    const items = await addItem({ type: 'text', content })
    return NextResponse.json(toClientItems(items))
  }

  if (type === 'image') {
    const file = form.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'Archivo no encontrado' }, { status: 400 })
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: 'Imagen demasiado grande (máx 10 MB)' }, { status: 400 })
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const blob = await put(`clips/${Date.now()}-${safeName}`, file, {
      access: 'private',
      addRandomSuffix: false,
      contentType: file.type || 'application/octet-stream',
    })

    const items = await addItem({ type: 'image', blobUrl: blob.url, fileName: file.name || undefined })
    return NextResponse.json(toClientItems(items))
  }

  if (type === 'file') {
    const file = form.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'Archivo no encontrado' }, { status: 400 })
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: 'Archivo demasiado grande (máx 50 MB)' }, { status: 400 })
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const blob = await put(`clips/${Date.now()}-${safeName}`, file, {
      access: 'private',
      addRandomSuffix: false,
      contentType: file.type || 'application/octet-stream',
    })

    const items = await addItem({
      type: 'file',
      blobUrl: blob.url,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || 'application/octet-stream',
    })
    return NextResponse.json(toClientItems(items))
  }

  return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
}

export async function DELETE(request: NextRequest) {
  const body = (await request.json()) as { id?: string; clearAll?: boolean }
  if (body.clearAll) {
    await clearAllItems()
    return NextResponse.json([])
  }
  if (!body.id) return NextResponse.json({ error: 'id requerido' }, { status: 400 })
  const items = await deleteItem(body.id)
  return NextResponse.json(toClientItems(items))
}
