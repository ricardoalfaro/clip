'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { ClipItem } from '@/lib/types'

type Theme = 'dark' | 'light' | 'system'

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

function IconSun() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  )
}

function IconMoon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

function IconMonitor() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  )
}

function IconFile() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  )
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function ClipboardPage() {
  const [items, setItems] = useState<ClipItem[]>([])
  const [status, setStatus] = useState<{ text: string; kind: 'ok' | 'err' | 'loading' } | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [theme, setTheme] = useState<Theme>('system')
  const [isDragging, setIsDragging] = useState(false)
  const mainRef = useRef<HTMLElement>(null)

  // ── Tema ────────────────────────────────────────────────────────────────────

  useEffect(() => {
    try {
      const saved = localStorage.getItem('clip-theme') as Theme | null
      if (saved && ['dark', 'light', 'system'].includes(saved)) setTheme(saved)
    } catch {}
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const apply = (dark: boolean) => root.classList.toggle('dark', dark)

    if (theme === 'dark') {
      apply(true)
    } else if (theme === 'light') {
      apply(false)
    } else {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      apply(mq.matches)
      const handler = (e: MediaQueryListEvent) => apply(e.matches)
      mq.addEventListener('change', handler)
      try { localStorage.setItem('clip-theme', theme) } catch {}
      return () => mq.removeEventListener('change', handler)
    }
    try { localStorage.setItem('clip-theme', theme) } catch {}
  }, [theme])

  const cycleTheme = () =>
    setTheme((t) => (t === 'dark' ? 'light' : t === 'light' ? 'system' : 'dark'))

  // ── Foco (paste sin clic previo) ─────────────────────────────────────────────

  useEffect(() => {
    mainRef.current?.focus()
  }, [])

  // ── Helpers de guardado ───────────────────────────────────────────────────────

  const setMsg = useCallback((text: string, kind: 'ok' | 'err' | 'loading', autoClear = true) => {
    setStatus({ text, kind })
    if (autoClear && kind !== 'loading') setTimeout(() => setStatus(null), 3000)
  }, [])

  const saveImage = useCallback(async (file: File) => {
    setMsg('Subiendo imagen…', 'loading', false)
    const form = new FormData()
    form.append('type', 'image')
    form.append('file', file, file.name || `paste-${Date.now()}.png`)
    const res = await fetch('/api/clip', { method: 'POST', body: form })
    if (res.ok) {
      setItems(await res.json())
      setMsg('Imagen guardada', 'ok')
    } else {
      const err = await res.json().catch(() => ({}))
      setMsg((err as { error?: string }).error ?? 'Error al guardar', 'err')
    }
  }, [setMsg])

  const saveFile = useCallback(async (file: File) => {
    setMsg(`Subiendo ${file.name}…`, 'loading', false)
    const form = new FormData()
    form.append('type', 'file')
    form.append('file', file, file.name)
    const res = await fetch('/api/clip', { method: 'POST', body: form })
    if (res.ok) {
      setItems(await res.json())
      setMsg(`${file.name} guardado`, 'ok')
    } else {
      const err = await res.json().catch(() => ({}))
      setMsg((err as { error?: string }).error ?? 'Error al guardar', 'err')
    }
  }, [setMsg])

  const saveText = useCallback(async (text: string, label = 'Texto guardado') => {
    setMsg('Guardando…', 'loading', false)
    const form = new FormData()
    form.append('type', 'text')
    form.append('content', text)
    const res = await fetch('/api/clip', { method: 'POST', body: form })
    if (res.ok) {
      setItems(await res.json())
      setMsg(label, 'ok')
    } else {
      const err = await res.json().catch(() => ({}))
      setMsg((err as { error?: string }).error ?? 'Error al guardar', 'err')
    }
  }, [setMsg])

  // ── Polling ───────────────────────────────────────────────────────────────────

  const fetchItems = useCallback(async () => {
    const res = await fetch('/api/clip')
    if (res.ok) setItems(await res.json())
  }, [])

  useEffect(() => {
    fetchItems()
    const interval = setInterval(fetchItems, 5000)
    return () => clearInterval(interval)
  }, [fetchItems])

  // ── Paste (escucha en document para capturar desde cualquier elemento) ────────

  const handlePaste = useCallback(
    async (e: ClipboardEvent) => {
      const clipItems = Array.from(e.clipboardData?.items ?? [])

      const imageItem = clipItems.find((i) => i.type.startsWith('image/'))
      if (imageItem) {
        e.preventDefault()
        const file = imageItem.getAsFile()
        if (file) await saveImage(file)
        return
      }

      // Archivo pegado (ej. desde Finder)
      const fileItem = clipItems.find((i) => i.kind === 'file')
      if (fileItem) {
        const file = fileItem.getAsFile()
        if (file) {
          e.preventDefault()
          if (file.type.startsWith('image/')) {
            await saveImage(file)
          } else {
            await saveFile(file)
          }
          return
        }
      }

      const text = e.clipboardData?.getData('text/plain')
      if (text?.trim()) {
        e.preventDefault()
        await saveText(text)
      }
    },
    [saveImage, saveFile, saveText]
  )

  useEffect(() => {
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [handlePaste])

  // ── Drag & drop (en window para evitar que el navegador abra el archivo) ───────

  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      e.preventDefault()
      if (e.dataTransfer?.types.some((t) => t === 'Files')) setIsDragging(true)
    }
    const onDragLeave = (e: DragEvent) => {
      if (!e.relatedTarget) setIsDragging(false)
    }
    const onDrop = async (e: DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const files = Array.from(e.dataTransfer?.files ?? [])
      if (!files.length) return
      const file = files[0]
      if (file.type.startsWith('image/')) {
        await saveImage(file)
      } else {
        await saveFile(file)
      }
    }
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [saveImage, saveFile, saveText, setMsg])

  // ── Acciones sobre ítems ──────────────────────────────────────────────────────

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
      // sin permisos de portapapeles
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────────

  const statusColor =
    status?.kind === 'ok'
      ? 'text-green-600 dark:text-green-400'
      : status?.kind === 'err'
        ? 'text-red-600 dark:text-red-400'
        : 'text-blue-600 dark:text-blue-400'

  const themeLabel = theme === 'dark' ? 'Oscuro' : theme === 'light' ? 'Claro' : 'Sistema'

  return (
    <main
      ref={mainRef}
      tabIndex={-1}
      className="outline-none min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 p-6 max-w-2xl mx-auto"
    >
      {/* Overlay de arrastre */}
      {isDragging && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className="absolute inset-0 bg-blue-500/10 border-4 border-dashed border-blue-500" />
          <p className="relative text-blue-600 dark:text-blue-400 text-xl font-semibold">
            Suelta para guardar
          </p>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold text-zinc-700 dark:text-zinc-300">Portapapeles</h1>
          {status && (
            <span className={`text-xs ${statusColor}`}>{status.text}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 dark:text-zinc-600 hidden sm:inline">
            clip.ricardoalfaro.cl
          </span>
          <button
            onClick={cycleTheme}
            title={`Tema: ${themeLabel}`}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {theme === 'dark' ? <IconMoon /> : theme === 'light' ? <IconSun /> : <IconMonitor />}
          </button>
        </div>
      </div>

      {/* Lista o estado vacío */}
      {items.length === 0 ? (
        <div className="text-center py-24">
          <p className="text-zinc-400 dark:text-zinc-600 text-sm">Sin elementos todavía</p>
          <p className="text-zinc-300 dark:text-zinc-700 text-xs mt-1">
            Pega con ⌘V o arrastra un archivo
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 group"
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  {item.type === 'text' ? (
                    <pre className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words font-mono max-h-48 overflow-y-auto">
                      {item.content}
                    </pre>
                  ) : item.type === 'image' ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.blobUrl}
                      alt="Imagen pegada"
                      className="max-w-full max-h-64 rounded-xl object-contain"
                    />
                  ) : (
                    <div className="flex items-center gap-3 py-1">
                      <div className="text-zinc-400 dark:text-zinc-500 shrink-0">
                        <IconFile />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate">
                          {item.fileName ?? 'archivo'}
                        </p>
                        <p className="text-xs text-zinc-400 dark:text-zinc-600">
                          {item.fileSize != null ? formatBytes(item.fileSize) : ''}
                          {item.mimeType ? ` · ${item.mimeType.split('/')[1] ?? item.mimeType}` : ''}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  {item.type === 'file' ? (
                    <a
                      href={item.blobUrl}
                      download={item.fileName}
                      className="text-xs text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors px-2 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      title="Descargar"
                    >
                      ↓
                    </a>
                  ) : (
                    <button
                      onClick={() => handleCopy(item)}
                      className="text-xs text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors px-2 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      title="Copiar"
                    >
                      {copiedId === item.id ? '✓' : '⎘'}
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-xs text-zinc-400 hover:text-red-500 transition-colors px-2 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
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
                      ? 'bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400'
                      : item.type === 'image'
                        ? 'bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400'
                        : 'bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {item.type === 'text' ? 'texto' : item.type === 'image' ? 'imagen' : (item.mimeType?.split('/')[1] ?? 'archivo')}
                </span>
                <span className="text-xs text-zinc-400 dark:text-zinc-600">
                  {timeAgo(item.timestamp)}
                </span>
                <span className="text-xs text-zinc-300 dark:text-zinc-700 ml-auto">
                  {timeLeft(item.expiresAt)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
