// Finds "follow on X to unlock" overlays and gets them out of the way. It never
// follows, posts or makes network requests of its own.
(() => {
  // An overlay must match all three of these to be removed automatically.
  const ASK = /\bfollow(ing)?\b|\b(repost|retweet)\b|\bcopy (the )?(post |tweet )?link\b|\b(post|tweet) link\b/i
  const ON_X = /@\w{1,15}\b|\b(on|to) (x|twitter)\b|\b(x|twitter) (post|account|profile)\b|\b(x|twitter)\.com\b/i
  const REWARD = /\bunlock|\breveal\b|\b(get|gain|for|free) access\b|\bcome back\b|\bto (continue|access|view|see|read|download|enter)\b|\bverify\b.{0,20}\bfollow|\bfollow\b[^.]{0,60}\bopens?\b/i

  // Some gates carry their own "I followed, open it" button.
  const HONOUR_BUTTON = /^(yes,? )?i(['’]ve| have)? (already )?followed\b/i

  // Never touched, even by the manual button: logins, payments, captchas, consent.
  const OFF_LIMITS_TEXT = /\b(log ?in|sign ?in|password|subscription|checkout|payment|per month|captcha|cookies?)\b|\/mo\b|[$€£]\s?\d|\bare (you )?human\b|\b(18|21)\+|\byour age\b/i
  const OFF_LIMITS_NODES = 'input[type=password],input[autocomplete^=cc-],iframe[src*=stripe],iframe[src*=captcha],iframe[src*="challenges.cloudflare"]'

  const X_LINK = 'a[href*="//x.com/"],a[href*="//www.x.com/"],a[href*="//twitter.com/"],a[href*="//www.twitter.com/"]'
  const DIALOGS = 'dialog[open],[role=dialog],[role=alertdialog],[aria-modal=true]'
  const MEDIA = 'canvas,video,iframe,img,main,article'
  const MAX_TEXT = 1200

  let enabled = true
  let removed = 0
  let stuck = false // a gate was put back because the page had nothing behind it

  const textOf = el => (el.innerText || '').trim()

  let undo = [] // reverses the current removal, in case the gate must be put back
  function force(el, prop, value) {
    const old = el.style.getPropertyValue(prop)
    const priority = el.style.getPropertyPriority(prop)
    undo.push(() => el.style.setProperty(prop, old, priority))
    el.style.setProperty(prop, value, 'important')
  }
  const isRoot = el => el === document.body || el === document.documentElement

  function isVisible(el) {
    const box = el.getBoundingClientRect()
    return box.width > 0 && box.height > 0 && getComputedStyle(el).visibility !== 'hidden'
  }

  function isFloating(el) {
    return ['fixed', 'absolute'].includes(getComputedStyle(el).position)
  }

  function candidates() {
    const found = new Set(document.querySelectorAll(DIALOGS))
    // Overlays built from plain divs: look at what is floating mid-screen.
    for (const hit of document.elementsFromPoint(innerWidth / 2, innerHeight / 2)) {
      for (let el = hit; el && !isRoot(el); el = el.parentElement) {
        if (isFloating(el)) found.add(el)
      }
    }
    return [...found].filter(el => !isRoot(el) && isVisible(el))
  }

  function isOffLimits(el, text) {
    return OFF_LIMITS_TEXT.test(text) || !!el.querySelector(OFF_LIMITS_NODES)
  }

  function isFollowGate(el) {
    const text = textOf(el)
    if (!text || text.length > MAX_TEXT || isOffLimits(el, text)) return false
    return ASK.test(text) && REWARD.test(text) && (ON_X.test(text) || !!el.querySelector(X_LINK))
  }

  // Manual mode: any floating box with a bit of text, minus the off-limits ones.
  function isAnyOverlay(el) {
    const text = textOf(el)
    return !!text && text.length <= MAX_TEXT && !el.querySelector('main,article') && !isOffLimits(el, text)
  }

  function isBackdrop(el) {
    if (el.matches(MEDIA) || el.querySelector(MEDIA) || textOf(el)) return false
    const style = getComputedStyle(el)
    const box = el.getBoundingClientRect()
    return isFloating(el) &&
      box.width >= innerWidth * 0.9 && box.height >= innerHeight * 0.9 &&
      (parseInt(style.zIndex, 10) > 0 || (style.backdropFilter || 'none') !== 'none')
  }

  // Is there less than this much text, and no media, besides header and footer?
  function isBlank(minText) {
    let length = textOf(document.body).length
    for (const el of document.querySelectorAll('header,footer,nav')) {
      if (!el.parentElement.closest('header,footer,nav')) length -= textOf(el).length
    }
    return length < minText && ![...document.querySelectorAll('canvas,video,iframe,img')].some(el => {
      const box = el.getBoundingClientRect()
      return isVisible(el) && box.width > 150 && box.height > 150
    })
  }

  // Some gates are the whole page, with the real content in a hidden section.
  function findHiddenContent(gate) {
    let best = null
    let bestScore = 0
    for (const el of document.body.querySelectorAll('section,div,article,main,ul,ol')) {
      if (gate.contains(el) || el.contains(gate)) continue
      if (getComputedStyle(el).display !== 'none') continue
      const text = el.textContent.trim()
      const links = el.querySelectorAll('a[href^=http]').length
      if (isOffLimits(el, text) || (ASK.test(text) && REWARD.test(text))) continue
      const score = text.length + links * 200
      if ((links || text.length > 80) && score > bestScore) [best, bestScore] = [el, score]
    }
    return best
  }

  // After a removal, make sure the page is not left empty. Content may still be
  // loading, so keep checking for about two seconds before giving up.
  function settle(gate, restore, deadline = Date.now() + 2000) {
    if (document.readyState !== 'loading') {
      if (!isBlank(40)) return
      const content = findHiddenContent(gate)
      if (content) {
        content.hidden = false
        if (getComputedStyle(content).display === 'none') content.style.setProperty('display', 'block', 'important')
        return
      }
      if (Date.now() >= deadline) {
        if (!isBlank(5)) return // short, but there is something there
        stuck = true
        removed--
        restore()
        return
      }
    }
    setTimeout(settle, 200, gate, restore, deadline)
  }

  function removeGate(gate) {
    undo = []
    // Take the wrapper too when it only exists to position the popup.
    let el = gate
    while (el.parentElement && !isRoot(el.parentElement) && isFloating(el.parentElement) &&
           textOf(el.parentElement).length <= textOf(gate).length + 40 &&
           !el.parentElement.querySelector(MEDIA)) el = el.parentElement

    // Undo what the gate did to the rest of the page.
    for (let node = el; node && !isRoot(node); node = node.parentElement) {
      for (const sibling of node.parentElement?.children || []) {
        if (sibling === node || !(sibling instanceof HTMLElement)) continue
        if (isBackdrop(sibling)) force(sibling, 'display', 'none')
        if (getComputedStyle(sibling).filter.includes('blur')) {
          force(sibling, 'filter', 'none')
          force(sibling, 'pointer-events', 'auto')
          force(sibling, 'user-select', 'auto')
        }
        if (sibling.inert) {
          sibling.inert = false
          undo.push(() => { sibling.inert = true })
        }
      }
    }

    // Native dialogs must be closed, or the page behind them stays inert.
    for (const dialog of [gate, ...gate.querySelectorAll('dialog')]) {
      if (dialog instanceof HTMLDialogElement && dialog.open) {
        const modal = dialog.matches(':modal')
        dialog.close()
        undo.push(() => modal ? dialog.showModal() : dialog.show())
      }
    }
    // Hidden, not deleted: deleting nodes can crash React pages.
    force(el, 'display', 'none')

    for (const root of [document.documentElement, document.body]) {
      const style = getComputedStyle(root)
      if (/hidden|clip/.test(style.overflowY)) force(root, 'overflow', 'auto')
      if (style.position === 'fixed') force(root, 'position', 'static')
    }
    removed++
    const steps = undo.reverse()
    settle(gate, () => steps.forEach(step => step()))
  }

  // Gates that guard a button on the page have to be answered, not just closed:
  // otherwise that button would do nothing. Close it only if answering fails.
  const answered = new WeakSet()
  function openGate(gate) {
    const button = [...gate.querySelectorAll('button,[role=button]')]
      .find(el => !el.disabled && HONOUR_BUTTON.test(el.textContent.trim()))
    if (!button || answered.has(gate)) return removeGate(gate)
    answered.add(gate)
    button.click()
    setTimeout(() => {
      if (isVisible(gate)) removeGate(gate)
      else removed++
    }, 300)
  }

  function scan(test = isFollowGate) {
    if (!document.body) return 0
    const before = removed
    for (const el of candidates()) {
      if (isVisible(el) && test(el)) openGate(el)
    }
    return removed - before
  }

  // Scan as soon as the page changes, then at most every 200ms.
  let timer = null
  let last = 0
  function schedule() {
    if (!enabled || stuck || timer !== null) return
    timer = setTimeout(() => {
      timer = null
      last = Date.now()
      if (enabled && !stuck) scan()
    }, Math.max(0, 200 - (Date.now() - last)))
  }

  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    if (message.type === 'force') scan(isAnyOverlay)
    reply({ host: location.hostname, removed, stuck })
  })

  chrome.storage.local.get({ disabledHosts: [] }).then(({ disabledHosts }) => {
    enabled = !disabledHosts.includes(location.hostname)
    if (!enabled) return
    const rule = siteRules[location.hostname.replace(/^www\./, '')]
    if (rule) {
      const run = () => { if (rule()) removed++ }
      if (document.readyState === 'loading') document.addEventListener('readystatechange', run, { once: true })
      else run()
    }
    new MutationObserver(schedule).observe(document, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['class', 'style', 'open', 'hidden', 'aria-hidden']
    })
    addEventListener('load', schedule)
    schedule()
  })
})()
