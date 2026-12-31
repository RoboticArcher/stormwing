import { freshLog, report, nextGoal, type Logbook } from './records'
import type { Flight } from './flight'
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

const logKey = 'logbook:v2'
type Receipt = ReturnType<typeof report> & { goal: string; log: Logbook }
export class FlightRecord {
  private paid = 0
  private rescued = 0
  private finished = false
  private pending = Promise.resolve()
  save(f: Flight, final = false) {
    // Capture at the break. Never read a moving simulation inside an IDB callback.
    const snapshot = {
      route: f.route,
      plane: f.plane,
      difficulty: f.difficulty,
      tick: f.tick,
      score: f.score,
      medals: f.medals,
      cleared: f.cleared,
      rescued: f.rescued,
    }
    const result = this.pending.then(() => this.commit(snapshot, final))
    this.pending = result.then(
      () => {},
      () => {},
    )
    return result
  }
  private async commit(f: Parameters<typeof report>[0], final: boolean) {
    if (this.finished) throw new Error('Flight already recorded')
    const tx = (await db).transaction('snapshots', 'readwrite')
    const store = tx.objectStore('snapshots')
    return new Promise<Receipt>((resolve, reject) => {
      const old = store.get('sunlit-atolls:kestrel:' + f.difficulty + ':v1')
      const request = store.get(logKey)
      let receipt: Receipt
      request.onsuccess = () => {
        const log: Logbook = request.result ?? freshLog()
        if (request.result) store.put(log, logKey + ':previous')
        const route = log.atolls[f.difficulty]
        if (Number.isSafeInteger(old.result))
          route.best = Math.max(route.best, old.result)
        const stats = report(f, log, final)
        log.exp += stats.exp - this.paid
        log.pilots += f.rescued - this.rescued
        receipt = { ...stats, goal: nextGoal(log), log }
        store.put(log, logKey)
      }
      tx.oncomplete = () => {
        this.paid = receipt.exp
        this.rescued = f.rescued
        this.finished = final
        resolve(receipt)
      }
      tx.onabort = () => reject(tx.error)
    })
  }
}

export async function readLog() {
  const store = (await db).transaction('snapshots').objectStore('snapshots')
  return new Promise<Logbook>((resolve, reject) => {
    const modes = ['Standard', 'Cadet'] as const
    const old = modes.map((mode) =>
      store.get('sunlit-atolls:kestrel:' + mode + ':v1'),
    )
    const request = store.get(logKey)
    request.onsuccess = () => {
      const log: Logbook = request.result ?? freshLog()
      modes.forEach((mode, i) => {
        if (Number.isSafeInteger(old[i].result))
          log.atolls[mode].best = Math.max(log.atolls[mode].best, old[i].result)
      })
      resolve(log)
    }
    request.onerror = () => reject(request.error)
  })
}
