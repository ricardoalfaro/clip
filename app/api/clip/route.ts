import { NextRequest, NextResponse } from 'next/server'
import { put } from '@vercel/blob'
import { addItem, deleteItem, getItems } from '@/lib/blob-store'
import type { ClipItem } from '@/lib/types'

const MAX_IMAGE_BYTES = 10 * 1024 * 1024

// Las imágenes son blobs privados; el navegador las accede a través del proxy autenticado.
function toClientItems(items: ClipItem[]): ClipItem[] {
  return items.map((item) =>
    item.type === 'image' && item.blobUrl
      ? { ...item, blobUrl: `/api/clip/image?u=${encodeURIComponent(item.blobUrl)}` }
      : item
  )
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

    const items = await addItem({ type: 'image', blobUrl: blob.url })
    return NextResponse.json(toClientItems(items))
  }

  return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
}

export async function DELETE(request: NextRequest) {
  const { id } = (await request.json()) as { id: string }
  // deleteItem borra el blob de imagen (si existe) y actualiza el índice
  const items = await deleteItem(id)
  return NextResponse.json(toClientItems(items))
}
