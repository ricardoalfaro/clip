'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { ClipItem, ClipItemType } from '@/lib/types'

type Photo = { url: string; author: string; authorUrl: string }

function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'ahora mismo'
  if (mins < 60) return `hace ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `hace ${hours} h`
  return `hace ${Math.floor(hours / 24)} d`
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function IconFile() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  )
}

function IconDownload() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  )
}

function IconSettings() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

function IconTrash() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}


type PendingItemState = { type: ClipItemType; fileName?: string; fileSize?: number; textPreview?: string }

function PendingCard({ item }: { item: PendingItemState }) {
  return (
    <li className="bg-black/65 backdrop-blur-sm border border-white/15 rounded-2xl p-4">
      {item.type === 'text' ? (
        item.textPreview ? (
          <pre className="text-sm text-white/35 whitespace-pre-wrap break-words font-mono max-h-40 overflow-hidden">
            {item.textPreview}
          </pre>
        ) : (
          <div className="space-y-2">
            <div className="h-2.5 bg-white/15 rounded-full animate-pulse" />
            <div className="h-2.5 bg-white/15 rounded-full w-5/6 animate-pulse" />
            <div className="h-2.5 bg-white/10 rounded-full w-2/3 animate-pulse" />
          </div>
        )
      ) : item.type === 'image' ? (
        <div className="w-full h-44 rounded-xl bg-white/8 animate-pulse flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" className="text-white/15">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <div className="text-white/25 shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            {item.fileName ? (
              <p className="text-sm font-medium text-white/45 truncate">{item.fileName}</p>
            ) : (
              <div className="h-3 bg-white/15 rounded-full w-3/4 animate-pulse" />
            )}
            {item.fileSize != null ? (
              <p className="text-xs text-white/25 mt-0.5">{formatBytes(item.fileSize)}</p>
            ) : (
              <div className="h-2.5 bg-white/10 rounded-full w-1/3 animate-pulse mt-1.5" />
            )}
          </div>
        </div>
      )}
      <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-white/10">
        <div className="h-4 w-10 bg-white/10 rounded-full animate-pulse" />
        <div className="h-3 w-14 bg-white/10 rounded-full animate-pulse" />
        <div className="ml-auto h-5 w-20 bg-white/10 rounded-lg animate-pulse" />
      </div>
    </li>
  )
}

export default function ClipboardPage() {
  const [items, setItems] = useState<ClipItem[]>([])
  const [status, setStatus] = useState<{ text: string; kind: 'ok' | 'err' | 'loading' } | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [photoLoaded, setPhotoLoaded] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [bgEnabled, setBgEnabled] = useState(true)
  const [confirmClear, setConfirmClear] = useState(false)
  const [gradient, setGradient] = useState('')
  const [storage, setStorage] = useState<{ usedBytes: number; totalBytes: number } | null>(null)
  const [pendingItem, setPendingItem] = useState<PendingItemState | null>(null)
  const mainRef = useRef<HTMLDivElement>(null)

  // ── Foto de fondo ─────────────────────────────────────────────────────────────

  // IDs de Picsum curados: fotógrafos especializados en cielos, auroras, estrellas y espacio
  // (Greg Rakozy, NASA, Jeremy Thomas, Jay Ruzesky, Skyler Smith, Anton Sulsky, Sunset Girl, Joshua Earle)
  const SKY_IDS = [116, 124, 399, 447, 548, 665, 685, 764, 770, 860, 883, 903, 967, 974, 1002, 1004, 1032, 1042, 1084]

  const loadPhoto = useCallback(async () => {
    try {
      const id = SKY_IDS[Math.floor(Math.random() * SKY_IDS.length)]
      const res = await fetch(`https://picsum.photos/id/${id}/info`)
      if (!res.ok) return
      const p = (await res.json()) as { id: string; author: string; url: string }
      setPhoto({ url: `https://picsum.photos/id/${id}/1920/1080`, author: p.author, authorUrl: p.url })
    } catch {}
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleBg = useCallback(() => {
    setBgEnabled((v) => {
      const next = !v
      localStorage.setItem('clip_bg', next ? 'on' : 'off')
      return next
    })
    setMenuOpen(false)
  }, [])

  useEffect(() => {
    // Restaurar preferencia de fondo
    setBgEnabled(localStorage.getItem('clip_bg') !== 'off')
    // Degradado aleatorio para cuando el fondo está apagado
    const h1 = Math.floor(Math.random() * 360)
    const h2 = (h1 + 50 + Math.floor(Math.random() * 60)) % 360
    setGradient(`linear-gradient(135deg, hsl(${h1} 35% 12%) 0%, hsl(${h2} 30% 7%) 100%)`)
    loadPhoto()
    mainRef.current?.focus()
  }, [loadPhoto])

  // Precargar imagen y detectar cuando está lista
  useEffect(() => {
    if (!photo?.url) return
    setPhotoLoaded(false)
    const img = new Image()
    img.onload = () => setPhotoLoaded(true)
    img.src = photo.url
  }, [photo?.url])

  // ── Helpers de guardado ───────────────────────────────────────────────────────

  const setMsg = useCallback((text: string, kind: 'ok' | 'err' | 'loading', autoClear = true) => {
    setStatus({ text, kind })
    if (autoClear && kind !== 'loading') setTimeout(() => setStatus(null), 3000)
  }, [])

  const fetchStorage = useCallback(async () => {
    const res = await fetch('/api/clip/storage')
    if (res.ok) setStorage(await res.json())
  }, [])

  const saveImage = useCallback(async (file: File) => {
    setMsg('Subiendo imagen…', 'loading', false)
    setPendingItem({ type: 'image', fileName: file.name || undefined })
    const form = new FormData()
    form.append('type', 'image')
    form.append('file', file, file.name || `paste-${Date.now()}.png`)
    const res = await fetch('/api/clip', { method: 'POST', body: form })
    setPendingItem(null)
    if (res.ok) {
      setItems(await res.json())
      setMsg('Imagen guardada', 'ok')
      fetchStorage()
    } else {
      const err = await res.json().catch(() => ({}))
      setMsg((err as { error?: string }).error ?? 'Error al guardar', 'err')
    }
  }, [setMsg, fetchStorage])

  const saveFile = useCallback(async (file: File) => {
    setMsg(`Subiendo ${file.name}…`, 'loading', false)
    setPendingItem({ type: 'file', fileName: file.name, fileSize: file.size })
    const form = new FormData()
    form.append('type', 'file')
    form.append('file', file, file.name)
    const res = await fetch('/api/clip', { method: 'POST', body: form })
    setPendingItem(null)
    if (res.ok) {
      setItems(await res.json())
      setMsg(`${file.name} guardado`, 'ok')
      fetchStorage()
    } else {
      const err = await res.json().catch(() => ({}))
      setMsg((err as { error?: string }).error ?? 'Error al guardar', 'err')
    }
  }, [setMsg, fetchStorage])

  const saveText = useCallback(async (text: string, label = 'Texto guardado') => {
    setMsg('Guardando…', 'loading', false)
    setPendingItem({ type: 'text', textPreview: text.slice(0, 200) })
    const form = new FormData()
    form.append('type', 'text')
    form.append('content', text)
    const res = await fetch('/api/clip', { method: 'POST', body: form })
    setPendingItem(null)
    if (res.ok) {
      setItems(await res.json())
      setMsg(label, 'ok')
      fetchStorage()
    } else {
      const err = await res.json().catch(() => ({}))
      setMsg((err as { error?: string }).error ?? 'Error al guardar', 'err')
    }
  }, [setMsg, fetchStorage])

  // ── Polling ───────────────────────────────────────────────────────────────────

  const fetchItems = useCallback(async () => {
    const res = await fetch('/api/clip')
    if (res.ok) setItems(await res.json())
  }, [])

  useEffect(() => {
    fetchItems()
    fetchStorage()
    const interval = setInterval(fetchItems, 5000)
    return () => clearInterval(interval)
  }, [fetchItems, fetchStorage])

  // ── Paste ─────────────────────────────────────────────────────────────────────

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

  // ── Drag & drop ───────────────────────────────────────────────────────────────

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
  }, [saveImage, saveFile])

  // ── Acciones ──────────────────────────────────────────────────────────────────

  async function handleDelete(id: string) {
    const res = await fetch('/api/clip', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (res.ok) { setItems(await res.json()); fetchStorage() }
  }

  async function handleClearAll() {
    const res = await fetch('/api/clip', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clearAll: true }),
    })
    if (res.ok) {
      setItems([])
      setMenuOpen(false)
      setConfirmClear(false)
      fetchStorage()
    }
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
    } catch {}
  }

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div
      ref={mainRef}
      tabIndex={-1}
      className="outline-none min-h-screen bg-zinc-950 relative"
    >
      {/* Fondo: foto o degradado de color */}
      {bgEnabled && photo ? (
        <div
          className="fixed inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-1000"
          style={{ backgroundImage: `url(${photo.url})`, opacity: photoLoaded ? 1 : 0 }}
        />
      ) : gradient ? (
        <div className="fixed inset-0 transition-opacity duration-700" style={{ background: gradient }} />
      ) : null}

      {/* Degradado oscuro para legibilidad */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/50 via-black/25 to-black/65 pointer-events-none" />

      {/* Resaltado al arrastrar */}
      {isDragging && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
          <div className="absolute inset-5 rounded-3xl border-2 border-dashed border-white/40 bg-white/5" />
          <p className="relative text-white/80 text-lg font-medium tracking-wide">Suelta para guardar</p>
        </div>
      )}

      {/* Contenido principal */}
      <div className="relative z-10 max-w-2xl mx-auto px-4 pt-10 pb-24">

        {/* Instrucción / estado */}
        <div className="flex justify-center">
          <span
            className={`text-xs bg-black/40 backdrop-blur-sm px-3 py-1.5 rounded-full select-none ${
              status
                ? status.kind === 'err'
                  ? 'text-red-400'
                  : status.kind === 'loading'
                    ? 'text-white/60'
                    : 'text-green-400'
                : 'text-white/50 pointer-events-none'
            }`}
          >
            {status ? status.text : 'Pega con ⌘V · arrastra archivos'}
          </span>
        </div>

        {/* Tarjetas */}
        {(pendingItem || items.length > 0) && (
          <ul className="mt-3 space-y-2">
            {pendingItem && <PendingCard item={pendingItem} />}
            {items.map((item) => (
              <li
                key={item.id}
                className="bg-black/65 backdrop-blur-sm border border-white/15 rounded-2xl p-4"
              >
                {/* Contenido del ítem */}
                {item.type === 'text' ? (
                  <pre className="text-sm text-white/85 whitespace-pre-wrap break-words font-mono max-h-40 overflow-y-auto">
                    {item.content}
                  </pre>
                ) : item.type === 'image' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.blobUrl}
                    alt="Imagen"
                    className="max-w-full max-h-56 rounded-xl object-contain"
                  />
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="text-white/40 shrink-0"><IconFile /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white/85 truncate">
                        {item.fileName ?? 'archivo'}
                      </p>
                      <p className="text-xs text-white/40 mt-0.5">
                        {item.fileSize != null ? formatBytes(item.fileSize) : ''}
                        {item.mimeType ? ` · ${item.mimeType.split('/')[1] ?? item.mimeType}` : ''}
                      </p>
                    </div>
                  </div>
                )}

                {/* Pie de tarjeta */}
                <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-white/10">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                      item.type === 'text'
                        ? 'bg-blue-500/20 text-blue-300'
                        : item.type === 'image'
                          ? 'bg-purple-500/20 text-purple-300'
                          : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {item.type === 'text'
                      ? 'texto'
                      : item.type === 'image'
                        ? 'imagen'
                        : (item.mimeType?.split('/')[1] ?? 'archivo')}
                  </span>

                  <span className="text-xs text-white/35">{timeAgo(item.timestamp)}</span>

                  <div className="ml-auto flex items-center gap-1.5">
                    {(item.type === 'text' || item.type === 'image') && (
                      <button
                        onClick={() => handleCopy(item)}
                        className="text-xs text-white/45 hover:text-white/80 px-2 py-1 rounded-lg hover:bg-white/10 transition-colors"
                        title="Copiar"
                      >
                        {copiedId === item.id ? '✓ Copiado' : '⎘ Copiar'}
                      </button>
                    )}
                    {(item.type === 'image' || item.type === 'file') && item.blobUrl && (
                      <a
                        href={item.blobUrl}
                        download={item.fileName ?? undefined}
                        className="flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                      >
                        <IconDownload />
                        Descargar
                      </a>
                    )}
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-white/30 hover:text-red-400 p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                      title="Eliminar"
                    >
                      <IconTrash />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Crédito de foto */}
      {bgEnabled && photo && photoLoaded && (
        <div className="fixed bottom-4 left-4 z-20">
          <a
            href={photo.authorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-white/55 bg-black/40 backdrop-blur-sm px-3 py-1.5 rounded-full hover:text-white/80 transition-colors"
          >
            Foto de {photo.author}
          </a>
        </div>
      )}

      {/* Contador de almacenamiento */}
      {storage && (
        <div className="fixed bottom-4 right-4 z-20">
          <span className="text-xs text-white/45 bg-black/40 backdrop-blur-sm px-3 py-1.5 rounded-full select-none">
            {formatBytes(storage.usedBytes)} / {formatBytes(storage.totalBytes)}
          </span>
        </div>
      )}

      {/* Ajustes */}
      <div className="fixed top-4 right-4 z-20">
        <button
          onClick={() => { setMenuOpen((o) => !o); setConfirmClear(false) }}
          className="w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm text-white/40 hover:text-white/70 flex items-center justify-center transition-colors"
          title="Ajustes"
        >
          <IconSettings />
        </button>
        {menuOpen && (
          <>
            <div className="fixed inset-0" onClick={() => { setMenuOpen(false); setConfirmClear(false) }} />
            <div className="absolute right-0 top-10 bg-black/85 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-xl min-w-48 z-10">
              <button
                onClick={toggleBg}
                className="w-full text-left px-4 py-2.5 text-sm text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              >
                {bgEnabled ? 'Apagar fondo' : 'Activar fondo'}
              </button>
              {bgEnabled && (
                <button
                  onClick={() => { loadPhoto(); setMenuOpen(false) }}
                  className="w-full text-left px-4 py-2.5 text-sm text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                >
                  Cambiar foto
                </button>
              )}
              <div className="border-t border-white/10" />
              {!confirmClear ? (
                <button
                  onClick={() => setConfirmClear(true)}
                  className="w-full text-left px-4 py-2.5 text-sm text-red-400/70 hover:text-red-400 hover:bg-white/10 transition-colors"
                >
                  Vaciar espacio…
                </button>
              ) : (
                <button
                  onClick={handleClearAll}
                  className="w-full text-left px-4 py-2.5 text-sm text-red-400 font-medium hover:bg-red-500/15 transition-colors"
                >
                  ¿Confirmar? Borrar todo
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
