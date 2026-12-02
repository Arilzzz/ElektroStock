// src/utils/cache.js

const memoryCache = new Map()
const inFlightRequests = new Map()
const keyGenerations = new Map()
let globalGeneration = 0

function getGeneration(key) {
  return globalGeneration + (keyGenerations.get(key) || 0)
}

export function normalizeParams(params = {}) {
  if (!params || typeof params !== 'object') return {}
  const normalized = {}
  Object.keys(params)
    .sort()
    .forEach((k) => {
      const val = params[k]
      if (val !== undefined && val !== null && val !== '') {
        normalized[k] = val
      }
    })
  return normalized
}

export function buildCacheKey(base, params) {
  if (params === undefined) return base
  return `${base}:${JSON.stringify(normalizeParams(params))}`
}

/** Simpan data ke memory & localStorage dengan TTL (detik) */
export function setCache(key, data, ttlSec) {
  const payload = {
    ts: Date.now(),
    ttl: ttlSec * 1000,
    data,
  }
  memoryCache.set(key, payload)
  try {
    localStorage.setItem(`cache:${key}`, JSON.stringify(payload))
  } catch {
    // Abaikan quota exceeded pada localStorage; memoryCache tetap aktif
  }
}

/** Ambil data dari cache bila masih valid; null bila tidak ada atau kedaluwarsa */
export function getCache(key) {
  const mem = memoryCache.get(key)
  if (mem) {
    if (Date.now() - mem.ts <= mem.ttl) {
      return mem.data
    }
    memoryCache.delete(key)
    localStorage.removeItem(`cache:${key}`)
    return null
  }

  const raw = localStorage.getItem(`cache:${key}`)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (Date.now() - parsed.ts > parsed.ttl) {
      localStorage.removeItem(`cache:${key}`)
      return null
    }
    memoryCache.set(key, parsed)
    return parsed.data
  } catch {
    localStorage.removeItem(`cache:${key}`)
    return null
  }
}

/** Cek apakah cache tersedia dan masih valid tanpa melempar error */
export function hasValidCache(key) {
  return getCache(key) !== null
}

/**
 * Ambil data dengan cache + deduplikasi request yang sedang berjalan (in-flight).
 * Mencegah request ganda saat MainLayout dan halaman aktif meminta data yang sama bersamaan.
 */
export function fetchWithCache(key, ttlSec, fetcher, { force = false } = {}) {
  if (!force) {
    const cached = getCache(key)
    if (cached !== null) {
      return Promise.resolve(cached)
    }

    if (inFlightRequests.has(key)) {
      return inFlightRequests.get(key)
    }
  }

  const requestGen = getGeneration(key)

  const promise = Promise.resolve()
    .then(() => fetcher())
    .then((data) => {
      // Hanya simpan ke cache jika key belum diinvalidasi selama request berlangsung
      if (getGeneration(key) === requestGen) {
        setCache(key, data, ttlSec)
      }
      return data
    })
    .finally(() => {
      if (inFlightRequests.get(key) === promise) {
        inFlightRequests.delete(key)
      }
    })

  inFlightRequests.set(key, promise)
  return promise
}

/** Hapus cache tertentu */
export function clearCache(key) {
  keyGenerations.set(key, (keyGenerations.get(key) || 0) + 1)
  memoryCache.delete(key)
  inFlightRequests.delete(key)
  localStorage.removeItem(`cache:${key}`)
}

/** Hapus cache berdasarkan prefix */
export function clearCacheByPrefix(prefix) {
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      keyGenerations.set(key, (keyGenerations.get(key) || 0) + 1)
      memoryCache.delete(key)
    }
  }
  for (const key of inFlightRequests.keys()) {
    if (key.startsWith(prefix)) {
      keyGenerations.set(key, (keyGenerations.get(key) || 0) + 1)
      inFlightRequests.delete(key)
    }
  }
  Object.keys(localStorage)
    .filter((k) => k.startsWith(`cache:${prefix}`))
    .forEach((k) => {
      const rawKey = k.slice('cache:'.length)
      keyGenerations.set(rawKey, (keyGenerations.get(rawKey) || 0) + 1)
      localStorage.removeItem(k)
    })
}

/** Hapus seluruh cache yang ber-prefix `cache:` */
export function clearAllCache() {
  globalGeneration += 1
  keyGenerations.clear()
  memoryCache.clear()
  inFlightRequests.clear()
  Object.keys(localStorage)
    .filter((k) => k.startsWith('cache:'))
    .forEach((k) => localStorage.removeItem(k))
}
