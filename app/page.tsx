'use client'

import { useState, useEffect, useCallback } from 'react'
import type { ClipItem } from '@/lib/types'

function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'ahora mismo'
  if (mins < 60) return `hace ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `hace ${hours} h`
  return `hace ${Math.floor(hours / 24)} d`
}

function timeLeft(expiresAt: number): string {
  const diff = expiresAt - Date.now()
  if (diff <= 0) return 'expirado'
  const hours = Math.floor(diff / 3_600_000)
  const mins = Math.floor((diff % 3_600_000) / 60_000)
  if (hours > 0) return `expira en ${hours} h ${mins} min`
  return `expira en ${mins} min`
}

export default function ClipboardPage() {
  const [items, setItems] = useState<ClipItem[]>([])
  const [status, setStatus] = useState<{ text: string; kind: 'ok' | 'err' | 'loading' } | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const setMsg = (text: string, kind: 'ok' | 'err' | 'loading', autoClear = true) => {
    setStatus({ text, kind })
    if (autoClear && kind !== 'loading') {
      setTimeout(() => setStatus(null), 3000)
    }
  }

  const fetchItems = useCallback(async () => {
    const res = await fetch('/api/clip')
    if (res.ok) setItems(await res.json())
  }, [])

  useEffect(() => {
    fetchItems()
    const interval = setInterval(fetchItems, 5000)
    return () => clearInterval(interval)
  }, [fetchItems])

  const handlePaste = useCallback(
    async (e: ClipboardEvent) => {
      const clipItems = Array.from(e.clipboardData?.items ?? [])

      const imageItem = clipItems.find((i) => i.type.startsWith('image/'))
      if (imageItem) {
        e.preventDefault()
        const file = imageItem.getAsFile()
        if (!file) return

        setMsg('Subiendo imagen...', 'loading', false)
        const form = new FormData()
        form.append('type', 'image')
        form.append('file', file, `paste-${Date.now()}.png`)

        const res = await fetch('/api/clip', { method: 'POST', body: form })
        if (res.ok) {
          setItems(await res.json())
          setMsg('Imagen guardada', 'ok')
        } else {
          const err = await res.json()
          setMsg(err.error ?? 'Error al guardar', 'err')
        }
        return
      }

      const text = e.clipboardData?.getData('text/plain')
      if (text?.trim()) {
        e.preventDefault()
        setMsg('Guardando...', 'loading', false)
        const form = new FormData()
        form.append('type', 'text')
        form.append('content', text)

        const res = await fetch('/api/clip', { method: 'POST', body: form })
        if (res.ok) {
          setItems(await res.json())
          setMsg('Texto guardado', 'ok')
        } else {
          setMsg('Error al guardar', 'err')
        }
      }
    },
    []
  )

  useEffect(() => {
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [handlePaste])

  async function handleDelete(id: string) {
    const res = await fetch('/api/clip', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (res.ok) setItems(await res.json())
  }

  async function handleCopy(item: ClipItem) {
    try {
      if (item.type === 'text' && item.content) {
        await navigator.clipboard.writeText(item.content)
      } else if (item.type === 'image' && item.blobUrl) {
        const res = await fetch(item.blobUrl)
        const blob = await res.blob()
        await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })])
      }
      setCopiedId(item.id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      // clipboard API not available or permission denied — silent fail
    }
  }

  const statusColor =
    status?.kind === 'ok'
      ? 'text-green-400'
      : status?.kind === 'err'
        ? 'text-red-400'
        : 'text-blue-400'

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-lg font-semibold text-zinc-300">Portapapeles</h1>
        <span className="text-xs text-zinc-600">clip.ricardoalfaro.cl</span>
      </div>

      {/* Zona de pegado */}
      <div
        className={`border-2 border-dashed rounded-2xl p-10 text-center mb-6 select-none transition-colors ${
          status?.kind === 'loading'
            ? 'border-blue-600 bg-blue-950/20'
            : 'border-zinc-800 hover:border-zinc-600'
        }`}
      >
        {status ? (
          <p className={`text-sm ${statusColor}`}>{status.text}</p>
        ) : (
          <>
            <p className="text-zinc-400 text-sm">Pega aquí con ⌘V</p>
            <p className="text-zinc-700 text-xs mt-1">Acepta texto e imágenes</p>
          </>
        )}
      </div>

      {/* Lista de ítems */}
      {items.length === 0 ? (
        <p className="text-zinc-700 text-sm text-center py-12">Sin elementos todavía</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 group">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  {item.type === 'text' ? (
                    <pre className="text-sm text-zinc-200 whitespace-pre-wrap break-words font-mono max-h-48 overflow-y-auto">
                      {item.content}
                    </pre>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.blobUrl}
                      alt="Imagen pegada"
                      className="max-w-full max-h-64 rounded-xl object-contain"
                    />
                  )}
                </div>

                {/* Acciones */}
                <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={() => handleCopy(item)}
                    className="text-xs text-zinc-500 hover:text-zinc-200 transition-colors px-2 py-1 rounded-lg hover:bg-zinc-800"
                    title="Copiar"
                  >
                    {copiedId === item.id ? '✓' : '⎘'}
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-xs text-zinc-600 hover:text-red-400 transition-colors px-2 py-1 rounded-lg hover:bg-zinc-800"
                    title="Eliminar"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-3">
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    item.type === 'text'
                      ? 'bg-blue-950 text-blue-400'
                      : 'bg-purple-950 text-purple-400'
                  }`}
                >
                  {item.type === 'text' ? 'texto' : 'imagen'}
                </span>
                <span className="text-xs text-zinc-600">{timeAgo(item.timestamp)}</span>
                <span className="text-xs text-zinc-700 ml-auto">{timeLeft(item.expiresAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
