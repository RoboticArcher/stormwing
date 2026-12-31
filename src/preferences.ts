import type { Difficulty } from './flight'
export interface Controls {
  hand: 'left' | 'right'
  gain: number
  reduce: boolean
  button?: boolean
  autoBomb?: boolean
  difficulty?: Difficulty
  volume?: number
}

const key = 'controls:v1'
const db = new Promise<IDBDatabase>((resolve, reject) => {
  const open = indexedDB.open('stormwing')
  open.onupgradeneeded = () => open.result.createObjectStore('snapshots')
  open.onsuccess = () => resolve(open.result)
  open.onerror = () => reject(open.error)
})

export async function readControls() {
  const store = (await db).transaction('snapshots').objectStore('snapshots')
  return new Promise<Controls | undefined>((resolve, reject) => {
    const request = store.get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function saveControls(controls: Controls) {
  const store = (await db)
    .transaction('snapshots', 'readwrite')
    .objectStore('snapshots')
  const current = store.get(key)
  current.onsuccess = () => {
    if (current.result) store.put(current.result, key + ':previous')
    store.put(controls, key)
  }
}

export async function recordScore(score: number, difficulty: Difficulty) {
  const recordKey = 'sunlit-atolls:kestrel:' + difficulty + ':v1'
  const tx = (await db).transaction('snapshots', 'readwrite')
  const store = tx.objectStore('snapshots')
  return new Promise<number>((resolve, reject) => {
    const request = store.get(recordKey)
    let best = 0
    request.onsuccess = () => {
      const previous = request.result
      if (Number.isSafeInteger(previous)) best = previous
      if (score > best) {
        if (best) store.put(best, recordKey + ':previous')
        best = score
        store.put(best, recordKey)
      }
    }
    tx.oncomplete = () => resolve(best)
    tx.onabort = () => reject(tx.error)
  })
}
