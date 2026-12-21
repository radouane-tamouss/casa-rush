// Standard Gamepad API order. Translate to the same actions as keyboard/touch.
const skate = ['KeyW','KeyS','Space','KeyX','KeyQ','KeyE','KeyG','KeyY',null,null,
  'KeyP','KeyV','KeyC','KeyF','Digit4','Digit5']
const foot = ['KeyW','ShiftLeft','Space','KeyE','KeyJ','KeyK','KeyL','KeyU',null,null,
  null,'Digit8','KeyC','KeyF']

export function createController(press, release, read = () => globalThis.navigator?.getGamepads?.(),
                                 clock = () => performance.now()) {
  let held = new Set(), previous = [], context = '', padId = ''
  let armed = 0, since = 0, centered = null, locked = false

  function clear() {
    for (const code of held) release(code)
    held.clear()
    armed = 0
    centered = null
    locked = false
  }

  function gesture(x, y, walking, next) {
    const now = clock(), ax = Math.abs(x), ay = Math.abs(y)
    if (Math.max(ax, ay) < .32) {
      locked = false
      centered ??= now
      return
    }
    if (locked) return
    // A fast reversal can pass through several neutral samples.
    if (centered !== null && now - centered > 145) armed = 0
    centered = null
    if (walking) {
      if (Math.max(ax, ay) > .67) {
        locked = true
        return ax > ay ? (x < 0 ? 'Digit6' : 'Digit7') : (y < 0 ? 'Digit4' : 'Digit5')
      }
    } else if (!armed) {
      if (ay > .61 && ay > ax) {
        armed = Math.sign(y)
        since = now
      }
    } else {
      let code
      if (ax > .61 && ax >= ay) code = armed > 0 ? (x < 0 ? 'KeyJ' : 'KeyK') : (x < 0 ? 'KeyU' : 'KeyL')
      else if (y * armed < -.61) code = armed > 0 ? 'Space' : 'KeyN'
      if (code) {
        armed = 0
        locked = true
        return code
      }
      if (now - since >= 230 && y * armed > .45) next.add(armed > 0 ? 'KeyZ' : 'ShiftLeft')
    }
  }

  return function poll(p, paused) {
    let pad
    try {
      for (const candidate of read() || []) {
        if (candidate?.mapping === 'standard' && candidate.connected !== false) {
          pad = candidate
          break
        }
      }
    } catch { /* Gamepad access may be disabled by browser permissions. */ }
    if (!pad) {
      if (padId) { clear(); previous = []; padId = '' }
      return
    }
    const id = pad.index + '/' + pad.id
    const mode = [p.route, p.walking, paused, !!p.crash, p.done].join('/')
    if (id !== padId || mode !== context) {
      clear()
      if (id !== padId) previous = []
      padId = id
      context = mode
    }
    const old = previous
    const buttons = previous = pad.buttons.map(b => b.pressed || b.value > .45)
    const hit = i => buttons[i] && !old[i]
    if (hit(9)) { press('Escape'); clear(); return }
    if (hit(8)) { clear(); press('KeyR'); return }
    if (paused) {
      if (hit(14) || hit(15)) {
        const index=(p.route+(hit(14)?3:1))%4
        press(index===3?'Home':'Digit'+(index+1))
      }
      return
    }
    if (p.crash || p.done) return

    const next = new Set()
    const mapping = p.walking || p.foot&&!p.vault ? foot : skate
    mapping.forEach((code, i) => {
      // Do not replay navigation as a 180 or 360 after changing courses.
      if (code && buttons[i] && (i < 12 || hit(i))) next.add(code)
    })
    const [x, y, rx, ry] = pad.axes
    if (Math.abs(x) > .31) next.add(x < 0 ? 'KeyA' : 'KeyD')
    if (Math.abs(y) > .56) next.add(y < 0 ? 'KeyW' : 'KeyS')
    if (next.has('KeyS')) next.delete('KeyW')
    const flick = gesture(rx, ry, p.walking, next)
    for (const code of held) if (!next.has(code)) release(code)
    for (const code of next) if (!held.has(code)) press(code)
    if (flick && !held.has(flick) && !next.has(flick)) {
      press(flick)
      release(flick)
    }
    held = next
  }
}
