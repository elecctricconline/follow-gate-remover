// Rules for sites where hiding the gate isn't enough, because the page only
// draws its content once its own "unlocked" note exists in this browser.
// A rule returns true if it got past the gate. Rules run just before the
// page's own deferred scripts. They only touch this browser: nothing is sent.
var siteRules = {
  // The course is a public page; only the front page has a gate.
  'aigame2027.xyz'() {
    if (location.pathname !== '/' || !document.querySelector('#gate-form')) return false
    location.replace('/course')
    return true
  },

  // The course is already downloaded; the page checks for a note in localStorage.
  'aifilm2027.xyz'() {
    const post = document.querySelector('#gate-post-link')?.href.match(/\.com\/(\w+)\/status\/(\d+)/)
    if (!post) return false
    const checksum = ts => {
      let h = 2166136261
      for (const c of `f27:${post[2]}:${post[1]}:${ts}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
      return h.toString(36)
    }
    let saved = {}
    try { saved = JSON.parse(localStorage.getItem('film27')) || {} } catch {}
    if (saved.open && saved.sig === checksum(saved.ts)) return false
    const ts = Date.now()
    // Keep any lesson progress that is already saved.
    localStorage.setItem('film27', JSON.stringify({ ...saved, open: true, linked: true, followed: true, ts, sig: checksum(ts) }))
    // If the page had already looked for the note, load it once more. This can't
    // loop: next time the note is valid and the rule stops above.
    const check = () => { if (document.querySelector('#gate:not([hidden])')) location.reload() }
    if (pageScriptsRan) check()
    else document.addEventListener('DOMContentLoaded', check)
    return true
  }
}
var pageScriptsRan = false
document.addEventListener('DOMContentLoaded', () => { pageScriptsRan = true })
