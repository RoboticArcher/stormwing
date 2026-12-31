export interface Controls {
  hand: 'left' | 'right'
  gain: number
  reduce: boolean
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
