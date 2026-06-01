// Fetches preview image from any URL using microlink.io (free, no key needed)
export async function fetchPreviewImage(url: string): Promise<string | null> {
  if (!url || !url.startsWith('http')) return null
  try {
    const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}`)
    const json = await res.json()
    return json?.data?.image?.url || json?.data?.logo?.url || null
  } catch {
    return null
  }
}
