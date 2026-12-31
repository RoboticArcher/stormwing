import { routes } from './campaign'
import { adjacent, dispatch, rules, splitTime, utcDay } from './daily'
import type { Logbook } from './records'

export function setupDispatch(
  log: () => Logbook,
  launch: (day: string) => void,
) {
  const el = (id: string) => document.getElementById(id)!
  const button = (id: string) => el(id) as HTMLButtonElement
  const modal = el('dispatch') as HTMLDialogElement
  const picker = el('day') as HTMLInputElement
  let date = utcDay()
  let followingToday = true
  function display(day: string) {
    picker.max = utcDay()
    if (!day || day < picker.min || day > picker.max)
      day = date > picker.max ? picker.max : date
    followingToday = day === picker.max
    picker.value = date = day
    const order = dispatch(day)
    const record = log().daily?.[order.key]
    button('older').disabled = day === picker.min
    button('newer').disabled = followingToday
    el('today').textContent = followingToday
      ? 'Today · UTC'
      : 'Archive · Today (UTC) ↗'
    const image = el('loaner') as HTMLImageElement
    image.src = '/' + order.plane.toLowerCase() + '.svg'
    el('mailRoute').textContent =
      'Route ' + String(order.route).padStart(2, '0') + ' · v' + rules
    el('mailPort').textContent = routes[order.route - 1].name
    el('mailPlane').textContent = order.plane + ' on loan'
    el('dailyBest').textContent = record
      ? record.best.toLocaleString('en-US')
      : 'No flights yet'
    for (const key of ['petrel', 'half', 'finish'] as const)
      el(key + 'Time').textContent = splitTime(record?.[key])
    el('flyDaily').textContent = followingToday ? 'Fly daily' : 'Fly archive'
  }
  const open = (day = utcDay()) => {
    display(day)
    modal.showModal()
  }
  button('daily').onclick = () => open()
  button('closeDaily').onclick = () => modal.close()
  picker.onchange = () => display(picker.value)
  button('older').onclick = () => display(adjacent(date, -1))
  button('newer').onclick = () => display(adjacent(date, 1))
  button('today').onclick = () => display(utcDay())
  button('flyDaily').onclick = () => {
    modal.close()
    launch(date)
  }
  const refresh = () => {
    if (modal.open && utcDay() !== picker.max)
      display(followingToday ? utcDay() : date)
  }
  document.addEventListener('visibilitychange', refresh)
  setInterval(refresh, 1000)
  return open
}
