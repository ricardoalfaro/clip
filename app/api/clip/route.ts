import { NextRequest, NextResponse } from 'next/server'
import { put, del } from '@vercel/blob'
import { addItem, deleteItem, findItem, getItems } from '@/lib/redis'

const MAX_IMAGE_BYTES = 10 * 1024 * 1024

export async function GET() {
  const items = await getItems()
  return NextResponse.json(items)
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
    return NextResponse.json(items)
  }

  if (type === 'image') {
    const file = form.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'Archivo no encontrado' }, { status: 400 })
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: 'Imagen demasiado grande (máx 10 MB)' }, { status: 400 })
    }

    const blob = await put(`clips/${Date.now()}-${file.name}`, file, { access: 'public' })
    const items = await addItem({ type: 'image', blobUrl: blob.url })
    return NextResponse.json(items)
  }

  return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
}

export async function DELETE(request: NextRequest) {
  const { id } = (await request.json()) as { id: string }

  const item = await findItem(id)
  if (item?.type === 'image' && item.blobUrl) {
    try {
      await del(item.blobUrl)
    } catch {
      // blob may already be gone
    }
  }

  const items = await deleteItem(id)
  return NextResponse.json(items)
}
