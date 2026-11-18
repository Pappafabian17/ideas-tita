import { blockElement } from './paper'
import { pageSwipeDirection } from './swipe'

export async function createBook(host, options) {
  const { PageFlip } = await import('page-flip')
  if (!host.isConnected) return null
  const root = document.createElement('div'); host.append(root)
  const engine = new PageFlip(root, { width: options.width, height: options.height, size: 'fixed',
    showCover: true, startPage: options.initial, usePortrait: options.portrait, useMouseEvents: false, flippingTime: 470,
    // The adapter already limits mouse input to the corners. PageFlip's own
    // click filter also rejects its programmatic backward turn in portrait.
    drawShadow: true, maxShadowOpacity: 0.18, showPageCorners: true, disableFlipByClick: false })
  let alive = true; let started = false; let frame; let cancelFrame; let pointer = null; let gesture
  let closing; let outgoing = []
  const nodes = options.pages.map((page, index) => {
    const element = document.createElement('div')
    element.className = 'notebook-leaf ' + (page.cover ? 'notebook-cover' : '')
    if (page.backCover) element.classList.add('notebook-back-cover')
    if (page.spreadSpacer) element.classList.add('notebook-spacer')
    if (page.cover) element.dataset.density = 'hard'
    element.dataset.page = index
    return element
  })
  function hydrate(index) {
    nodes.forEach((element, i) => {
      if (Math.abs(i - index) > 3 && !options.pages[i].cover) { element.replaceChildren(); return }
      if (element.childNodes.length) return
      const content = document.createElement('div'); content.className = 'recipe-paper-content'
      options.pages[i].blocks.forEach((block) => content.append(blockElement(block)))
      element.append(content)
      if (!options.pages[i].cover && !options.pages[i].spreadSpacer) {
        const number = document.createElement('span')
        number.className = 'paper-number'
        number.textContent = String(i)
        element.append(number)
      }
    })
  }
  hydrate(options.initial)
  engine.on('flip', (event) => { if (alive) { hydrate(event.data); if (started) options.onFlip(event.data) } })
  engine.on('changeState', (event) => { if (alive && started) { root.dataset.state = event.data; options.onState(event.data) } })
  let notifyInit
  const initialized = new Promise((resolve) => { notifyInit = resolve; engine.on('init', resolve) })
  // 2.0.7 does not cancel its render loop/resize listener in destroy(). Capture
  // only synchronous initialization registrations, then own and cancel the loop.
  const nativeFrame = window.requestAnimationFrame
  const nativeAdd = window.addEventListener
  const nativeTimeout = window.setTimeout
  const frames = []; const listeners = []; const timers = []
  try {
    window.requestAnimationFrame = (callback) => { const id = nativeFrame.call(window, callback); frames.push(id); return id }
    window.addEventListener = function (type, callback, config) { if (type === 'resize') listeners.push(callback); return nativeAdd.call(this, type, callback, config) }
    window.setTimeout = function (callback, delay, ...args) { const id = nativeTimeout.call(this, callback, delay, ...args); timers.push(id); return id }
    engine.loadFromHTML(nodes)
  } finally {
    window.requestAnimationFrame = nativeFrame; window.addEventListener = nativeAdd
    window.setTimeout = nativeTimeout
    frames.forEach((id) => cancelAnimationFrame(id))
  }
  const renderer = engine.getRender()
  const startAnimation = renderer.startAnimation.bind(renderer)
  renderer.startAnimation = (frames, duration, done) => {
    // PageFlip 2.0.7 samples its supplied frames linearly. Ease those samples
    // for a clean landing while keeping the pointer-driven part responsive.
    const settling = engine.getState() === 'user_fold'
    const lastFrame = frames.length - 1
    const eased = frames.map((_, index) => {
      const progress = lastFrame > 0 ? index / lastFrame : 1
      const position = settling ? 1 - (1 - progress) ** 2 : progress * progress * (3 - 2 * progress)
      return frames[Math.round(position * lastFrame)]
    })
    startAnimation(eased, Math.max(125, duration), done)
  }
  const tick = (time) => { if (!alive) return; renderer.render(time); frame = requestAnimationFrame(tick) }
  frame = requestAnimationFrame(tick)
  const ready = initialized.then(() => {
    if (!alive) return false
    started = true
    engine.turnToPage(Math.min(options.initial, nodes.length - 1))
    root.dataset.state = engine.getState()
    return true
  })
  function point(event) {
    const rect = engine.getUI().getDistElement().getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }
  const last = nodes.length - 1
  function canCloseBackCover() {
    const lastSpread = last - (options.portrait ? 1 : 2)
    return options.pages[last].backCover && engine.getCurrentPageIndex() === lastSpread
  }
  function closeBackCover() {
    if (typeof root.animate !== 'function') {
      engine.turnToPage(last)
      return
    }
    root.dataset.state = 'closing_cover'
    options.onState('closing_cover')
    const backCover = nodes[last]
    const timing = { duration: 240, easing: 'ease-in-out', fill: 'forwards' }
    // Keep the last spread in place until the cover has fully faded in.
    backCover.classList.add('book-back-transition')
    closing = backCover.animate([
      { opacity: 0, transform: 'translateX(6px)' },
      { opacity: 1, transform: 'translateX(0)' },
    ], timing)
    const fadeOut = [{ opacity: 1 }, { opacity: 0 }]
    const coveredContent = nodes[engine.getCurrentPageIndex()].firstElementChild
    outgoing = [coveredContent.animate(fadeOut, { ...timing, duration: 120 })]
    if (!options.portrait) outgoing.push(nodes[last - 1].animate(fadeOut, timing))
    closing.finished.then(() => {
      if (!alive) return
      engine.turnToPage(last)
      renderer.render(performance.now())
      backCover.classList.remove('book-back-transition')
      closing.cancel()
      outgoing.forEach(animation => animation.cancel())
      outgoing = []
      closing = null
      root.dataset.state = 'read'
      options.onState('read')
    }, () => {})
  }
  function next() {
    if (closing || engine.getState() !== 'read') return
    if (canCloseBackCover()) closeBackCover()
    else engine.flipNext('bottom')
  }
  function down(event) {
    if (pointer !== null || closing || engine.getState() !== 'read') return
    const pos = point(event); const rect = engine.getBoundsRect()
    if (options.portrait && event.pointerType === 'touch') {
      if (!event.isPrimary) return
      pointer = event.pointerId
      gesture = { start: pos, swipe: true }
      root.setPointerCapture(pointer)
      return
    }
    const visibleWidth = engine.getUI().getDistElement().getBoundingClientRect().width
    if ((pos.x > 52 && pos.x < visibleWidth - 52) || (pos.y > 60 && pos.y < rect.height - 60)) return
    gesture = { start: pos, forward: pos.x > visibleWidth / 2, dragging: false }
    const current = engine.getCurrentPageIndex()
    if ((gesture.forward && current >= nodes.length - 1) || (!gesture.forward && current === 0)) return
    pointer = event.pointerId; root.setPointerCapture(pointer); event.preventDefault()
    if (gesture.forward && canCloseBackCover()) { gesture.swipe = true; return }
    engine.startUserTouch(pos)
  }
  function move(event) {
    if (pointer !== event.pointerId || gesture.swipe) return
    const pos = point(event)
    event.preventDefault()
    if (!gesture.dragging) {
      if (Math.abs(pos.x - gesture.start.x) <= 5) return
      if (!engine.getFlipController().start(gesture.start)) return
      gesture.dragging = true
    }
    engine.userMove(pos, true)
    gesture.last = pos
  }
  function up(event) {
    if (pointer !== event.pointerId) return
    pointer = null
    const pos = point(event); const rect = engine.getBoundsRect()
    if (gesture.swipe) {
      if (event.type !== 'pointerup' || engine.getState() !== 'read') return
      const direction = pageSwipeDirection(gesture.start, pos, rect.pageWidth)
      const current = engine.getCurrentPageIndex()
      if (direction === 1 && current < nodes.length - 1) next()
      if (direction === -1 && current > 0) engine.flipPrev('bottom')
      return
    }
    if (!gesture.dragging) {
      engine.userStop(pos, event.type !== 'pointerup')
      return
    }
    const distance = gesture.forward ? gesture.start.x - pos.x : pos.x - gesture.start.x
    const hinge = rect.left + rect.width / 2
    if (event.type !== 'pointerup') {
      const { start, last } = gesture
      const began = performance.now()
      function returnFold(time) {
        const progress = Math.min((time - began) / 140, 1)
        engine.userMove({
          x: last.x + (start.x - last.x) * progress,
          y: last.y + (start.y - last.y) * progress,
        }, true)
        if (progress < 1) cancelFrame = requestAnimationFrame(returnFold)
        else engine.userStop(start)
      }
      cancelFrame = requestAnimationFrame(returnFold)
      return
    }
    const stillBeforeHinge = gesture.forward ? pos.x >= hinge : pos.x <= hinge
    if (options.portrait && stillBeforeHinge && distance > rect.pageWidth * 0.35) {
      // Only assist a portrait drag that cannot reach the hinge on screen.
      engine.userMove({ x: hinge + (gesture.forward ? -1 : 1), y: pos.y }, true)
    }
    engine.userStop(pos)
  }
  root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move)
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up)
  root.addEventListener('lostpointercapture', up)
  // Transparent targets keep the desktop corner handles available over the paper.
  for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
    const handle = document.createElement('span'); handle.className = 'page-corner ' + corner
    root.append(handle)
  }
  return {
    ready,
    next,
    previous: () => { if (!closing && engine.getState() === 'read') engine.flipPrev('bottom') },
    turn: (index, animate = true) => { if (!closing && engine.getState() === 'read') animate ? engine.flip(index, 'bottom') : engine.turnToPage(index) },
    destroy: () => {
      alive = false; cancelAnimationFrame(frame); cancelAnimationFrame(cancelFrame)
      closing?.cancel()
      outgoing.forEach(animation => animation.cancel())
      timers.forEach((id) => clearTimeout(id)); notifyInit()
      listeners.forEach((callback) => window.removeEventListener('resize', callback))
      root.removeEventListener('pointerdown', down); root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerup', up); root.removeEventListener('pointercancel', up)
      root.removeEventListener('lostpointercapture', up)
      engine.destroy()
    },
  }
}
