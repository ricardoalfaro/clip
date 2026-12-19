export type ClipItemType = 'text' | 'image' | 'file'

export interface ClipItem {
  id: string
  type: ClipItemType
  content?: string
  blobUrl?: string
  fileName?: string
  fileSize?: number
  mimeType?: string
  timestamp: number
  expiresAt: number
}
