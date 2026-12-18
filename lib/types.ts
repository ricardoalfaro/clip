export type ClipItemType = 'text' | 'image'

export interface ClipItem {
  id: string
  type: ClipItemType
  content?: string
  blobUrl?: string
  timestamp: number
  expiresAt: number
}
