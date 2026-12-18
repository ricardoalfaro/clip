export async function computeAuthToken(): Promise<string> {
  const password = process.env.CLIP_PASSWORD ?? ''
  const secret = process.env.CLIP_SECRET ?? 'fallback-dev-secret'

  const encoder = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', keyMaterial, encoder.encode(password))
  const bytes = new Uint8Array(signature)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
