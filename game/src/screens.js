import styles from '../menu.css?inline'
import { config as c } from './config.js'
import { records } from './records.js'
import { lettering } from './title.js'

const el = (id) => document.getElementById(id)
const pad = (n) => String(Math.floor(n)).padStart(2, '0')
export function screens(action) {
  const css = document.createElement('style')
  css.textContent = styles
  document.head.append(css)
  lettering()
  let mode = 'menu',
    origin = 'menu'
  const main = el('screen'),
    buttons = ['primary', 'restart', 'controls', 'home']
  const labels = {
    menu: ['', 'Start game'],
    help: ['Controls', 'Back'],
    paused: ['Paused', 'Resume'],
    escaped: ['Escaped', 'Play again'],
    caught: ['Caught', 'Retry'],
  }
  function show(next, run) {
    mode = next
    main.dataset.mode = next
    el('status').textContent = ''
    const playing = next === 'playing'
    main.hidden = playing
    el('overlay').hidden = !playing
    if (!playing) {
      el('record').hidden = true
      el('mask').hidden = true
    } else return
    const [headline, primary] = labels[next]
    el('headline').textContent = headline
    el('headline').hidden = !headline
    el('logo').hidden = next !== 'menu'
    el('guide').hidden = next !== 'help'
    el('primary').textContent = primary
    el('restart').hidden = next !== 'paused'
    el('home').hidden = ['menu', 'help'].includes(next)
    el('controls').hidden = !['menu', 'paused'].includes(next)
    const result = !['menu', 'help'].includes(next)
    el('summary').hidden = !result
    if (result) {
      const s = run.inventory
      el('summary').textContent =
        pad(run.elapsed / 60) +
        ':' +
        pad(run.elapsed % 60) +
        '   ·   ' +
        s.keys +
        '/' +
        c.requiredKeys +
        ' keys   ·   ' +
        s.read.size +
        '/' +
        records.length +
        ' logs'
    }
    el('sector').textContent =
      next === 'caught'
        ? 'SIGNAL LOST'
        : next === 'escaped'
          ? 'EXIT  /  GROUND FLOOR'
          : 'CAM 04   /   EAST WING'
    el('rec').textContent =
      next === 'caught' ? 'OFFLINE' : next === 'escaped' ? 'CLEAR' : 'REC'
  }
  function choose(id) {
    if (mode === 'help') {
      action(origin)
      return
    }
    if (id === 'controls') {
      origin = mode
      show('help')
      return
    }
    if (id === 'home') {
      action('menu')
      return
    }
    action(id === 'primary' && mode === 'paused' ? 'resume' : 'start')
  }
  for (const id of buttons) el(id).onclick = () => choose(id)
  return {
    show,
    back() {
      if (mode === 'help') choose('primary')
    },
    error() {
      el('status').textContent =
        'Mouse capture was blocked. Click again to continue in a desktop browser.'
    },
    tick(time) {
      const s = Math.floor(time) + c.cameraStart
      el('timestamp').textContent =
        pad((s / 3600) % 24) + ':' + pad((s / 60) % 60) + ':' + pad(s % 60)
    },
  }
}
