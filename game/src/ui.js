import { records } from './records.js'
import styles from '../hud.css?inline'
import { config as c } from './config.js'
export function hud() {
  const style = document.createElement('style')
  style.textContent = styles
  document.head.append(style)
  const el = (id) => document.getElementById(id)
  const count = el('count'),
    bar = el('charge'),
    percent = el('percent'),
    power = el('power'),
    prompt = el('prompt'),
    mask = el('mask'),
    objective = el('objective')
  const write = (node, value) => {
    if (node.textContent !== value) node.textContent = value
  }
  return (state, p) => {
    const fraction = state.charge / c.batterySeconds
    write(count, state.keys + ' / ' + c.requiredKeys)
    write(percent, Math.ceil(fraction * 100) + '%')
    bar.style.transform = 'scaleX(' + fraction + ')'
    power.classList.toggle('low', fraction <= c.lowPower)
    power.classList.toggle('lit', state.on)
    mask.hidden = !state.hidden
    write(
      objective,
      state.unlocked
        ? 'EXIT OPEN'
        : state.keys === c.requiredKeys
          ? 'RETURN TO RECEPTION'
          : 'EXIT KEYS',
    )
    const target = state.target(p)
    const actions = {
      note: 'Read shift log',
      key: 'Take key',
      locker: state.hidden ? 'Leave locker' : 'Hide in locker',
      battery: 'Take battery',
      exit: state.keys === c.requiredKeys ? 'Unlock exit' : 'Check locked exit',
    }
    const label =
      state.timer > 0
        ? state.message
        : target
          ? '[E]  ' + actions[target.kind]
          : ''
    const note = state.reading
    el('record').hidden = !note
    if (note) {
      write(el('stamp'), 'ST. ORISON    /    ' + note.time)
      write(el('subject'), note.title)
      write(el('copy'), note.text)
      write(el('author'), note.author)
      write(
        el('found'),
        'FILES FOUND   ' + state.read.size + ' / ' + records.length,
      )
    }
    prompt.hidden = !label || !!note
    write(prompt, label)
  }
}
