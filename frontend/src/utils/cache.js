// src/utils/cache.js
/** Simpan data ke localStorage dengan TTL (detik) */
export function setCache(key, data, ttlSec) {
  const payload = {
    ts: Date.now(),
    ttl: ttlSec * 1000,
    data,
  }
  localStorage.setItem(`cache:${key}`, JSON.stringify(payload))
}

/** Ambil data dari cache bila masih valid; null bila tidak ada atau kedaluwarsa */
export function getCache(key) {
  const raw = localStorage.getItem(`cache:${key}`)
  if (!raw) return null
  try {
    const { ts, ttl, data } = JSON.parse(raw)
    if (Date.now() - ts > ttl) {
      localStorage.removeItem(`cache:${key}`)
      return null
    }
    return data
  } catch {
    return null
  }
}

/** Hapus cache tertentu */
export function clearCache(key) {
  localStorage.removeItem(`cache:${key}`)
}

/** Hapus cache berdasarkan prefix */
export function clearCacheByPrefix(prefix) {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(`cache:${prefix}`))
    .forEach((k) => localStorage.removeItem(k))
}

/** Hapus seluruh cache yang ber-prefix `cache:` */
export function clearAllCache() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith('cache:'))
    .forEach((k) => localStorage.removeItem(k))
}
