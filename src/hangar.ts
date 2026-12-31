import {
  editProfile,
  parseTransfer,
  transferLimit,
  replaceSave,
  type Transfer,
} from './preferences'
import {
  modules,
  prices,
  upgrade,
  fit,
  callsigns,
  pilot,
  effect,
  type Profile,
} from './workshop'
import { ranks } from './lab'

const el = (name: string) => document.getElementById(name)!
const button = (name: string) => el(name) as HTMLButtonElement
const signs = el('callsign') as HTMLSelectElement
const file = el('file') as HTMLInputElement
const icons = [
  'M5 3v11a7 7 0 0 0 14 0V3h-5v11a2 2 0 0 1-4 0V3z M5 8h5m4 0h5',
  'M12 2L3 6v5q0 7 9 11 9-4 9-11V6z M12 6v11m-5-7h10',
  'M13 2L4 14h7l-1 8 10-13h-8z',
]
export function setupHangar(get: () => Transfer, set: (log: Profile) => void) {
  function tab(name: string) {
    for (const t of ['fleet', 'master', 'shop', 'log', 'save']) {
      el(t + 'Tab').setAttribute('aria-pressed', String(t === name))
      el(t + 'Panel').hidden = t !== name
    }
    el('bay').scrollTop = 0
  }
  for (const t of ['fleet', 'master', 'shop', 'log', 'save'])
    el(t + 'Tab').onclick = () => tab(t)
  el('closeBay').onclick = () => (el('bay') as HTMLDialogElement).close()
  let pending = false
  async function edit(fn: (p: Profile) => void) {
    if (pending) return
    pending = true
    try {
      const profile = await editProfile(fn)
      set(profile)
      render(profile)
      el('saveError').textContent = ''
    } catch {
      el('saveError').textContent = 'Could not save changes. Try again.'
    } finally {
      pending = false
    }
  }
  signs.onchange = () => {
    const index = signs.selectedIndex
    void edit((p) => {
      p.callsign = index
    })
  }
  function render(p: Profile) {
    const { level, progress, cost } = pilot(p.exp)
    el('pilot').textContent = callsigns[p.callsign] + ' · Lv' + level
    el('experience').textContent = cost
      ? progress + ' / ' + cost + ' EXP'
      : 'Maximum level'
    el('scrap').textContent = p.scrap + ' scrap'
    const open = Math.floor(level / 5) + 1
    signs.replaceChildren(...callsigns.slice(0, open).map((s) => new Option(s)))
    signs.selectedIndex = p.callsign
    signs.disabled = open === 1
    el('milestone').textContent =
      open === callsigns.length
        ? 'All callsigns earned'
        : 'Lv' + open * 5 + ' · Unlock “' + callsigns[open] + '”'
    el('parts').replaceChildren(
      ...modules.map((part, i) => {
        const row = document.createElement('div')
        const rank = p.ranks[part],
          active = p.fitted === part,
          cost = prices[rank]
        const locked = level < i + 2
        row.classList.toggle('fitted', active)
        row.setAttribute('role', 'group')
        row.setAttribute('aria-label', part + (active ? ' equipped' : ''))
        row.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
          icons[i] +
          '"/></svg><div><strong>' +
          part +
          ' ' +
          ranks[rank] +
          '</strong><small>' +
          effect(part, rank || 1) +
          '</small></div>'
        const mount = document.createElement('button')
        mount.textContent = active
          ? 'Remove'
          : rank
            ? 'Equip'
            : locked
              ? 'Lv' + (i + 2)
              : 'Buy'
        mount.disabled = !rank
        mount.setAttribute('aria-pressed', String(active))
        mount.onclick = () => edit((q) => fit(q, active ? null : part))
        if (rank || locked) row.append(mount)
        if (cost) {
          const buy = document.createElement('button')
          buy.className = 'purchase'
          buy.disabled = locked || p.scrap < cost
          buy.textContent =
            (rank
              ? 'Upgrade to ' +
                ranks[rank + 1] +
                ' · ' +
                effect(part, rank + 1) +
                ' · '
              : locked
                ? ''
                : 'Buy · ') +
            cost +
            ' scrap'
          buy.onclick = () =>
            edit((q) => {
              upgrade(q, part)
              if (!q.fitted) fit(q, part)
            })
          row.append(buy)
        }
        return row
      }),
    )
  }
  let incoming: Transfer | undefined
  function reset() {
    incoming = undefined
    el('confirm').hidden = true
    el('validation').textContent = ''
    file.value = ''
  }
  el('cancel').onclick = reset
  el('export').onclick = () => {
    const copy = get()
    const name = 'Stormwing-Lv' + pilot(copy.log.exp).level + '.json'
    const backup = new File([JSON.stringify(copy)], name, {
      type: 'application/json',
    })
    if (navigator.canShare?.({ files: [backup] })) {
      navigator.share({ files: [backup] }).catch((error) => {
        if (error.name !== 'AbortError') download(backup)
      })
    } else download(backup)
  }
  function download(backup: File) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(backup)
    a.download = backup.name
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  }
  el('import').onclick = () => {
    reset()
    file.click()
  }
  file.onchange = async () => {
    const data = file.files?.[0]
    if (!data) return
    try {
      if (data.size > transferLimit) throw Error()
      incoming = parseTransfer(await data.text())
      const p = incoming.log
      el('validation').textContent =
        'Replace this pilot with ' +
        callsigns[p.callsign] +
        ' · Lv' +
        pilot(p.exp).level +
        ' · ' +
        p.exp +
        ' EXP · ' +
        p.scrap +
        ' scrap · ' +
        p.pilots +
        ' rescued · ' +
        incoming.plane +
        '?'
      el('confirm').hidden = false
    } catch {
      el('validation').textContent =
        'Invalid or unsupported save. No changes made.'
    }
  }
  el('replace').onclick = async () => {
    if (!incoming) return
    const selected = incoming
    button('replace').disabled = true
    try {
      await replaceSave(selected)
      try {
        localStorage.setItem('stormwing:plane:v1', selected.plane)
        localStorage.setItem('stormwing:route:v1', String(selected.route))
      } catch {}
      location.reload()
    } catch {
      button('replace').disabled = false
      el('validation').textContent = 'Import failed. Your save is unchanged.'
    }
  }
  return (p: Profile) => {
    render(p)
    reset()
    tab('fleet')
  }
}
