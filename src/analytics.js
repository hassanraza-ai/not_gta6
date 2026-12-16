const site = '/not_gta6/'
const preference = 'pages.analytics.disabled'
const gaCookie = '_ga_SHWY9FXZK6'

// Share the GitHub Pages preference, but never start measurement in local builds, embeds or forks.
export function setupAnalytics(open, close) {
  if (
    window !== window.top ||
    location.origin !== 'https://hassanraza-ai.github.io' ||
    ![site, site + 'index.html'].includes(location.pathname)
  )
    return

  const privacy = document.getElementById('privacy')
  const state = document.getElementById('analyticsState')
  const toggle = document.getElementById('analyticsToggle')
  const cookies = document.getElementById('analyticsCookies')
  const note = document.getElementById('analyticsNote')
  const privateMode = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'
  let frame, clarityScript
  let recording = false
  let accepted = false
  let storageBlocked = false

  function startClarity() {
    if (!frame || recording || location.search || location.hash) return
    if (typeof window.clarity === 'function') {
      document.body.setAttribute('data-clarity-mask', 'true')
      window.clarity('start', {
        projectId: 'zrx0ml1gmb',
        upload: 'https://s.clarity.ms/collect',
        track: false,
        content: false,
        cookies: [],
      })
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' })
      recording = true
    } else if (!clarityScript) {
      clarityScript = document.createElement('script')
      clarityScript.async = true
      clarityScript.crossOrigin = 'anonymous'
      clarityScript.referrerPolicy = 'no-referrer'
      clarityScript.integrity = 'sha384-EulskTG3VlE3QzDhQL3lKPrNbRmMMysRAVap3AGoXRZ+qHqYnkrYPzoTiIB0VKOi'
      clarityScript.src = 'https://scripts.clarity.ms/0.8.82-beta/clarity.js'
      clarityScript.onload = startClarity
      document.head.append(clarityScript)
    }
  }

  function stopClarity() {
    if (recording) window.clarity('stop')
    recording = false
  }

  function clearCookies() {
    try {
      for (const name of ['_ga', gaCookie, '_clck', '_clsk']) {
        const expired = name + '=; Max-Age=0; Path=/; Secure'
        document.cookie = expired
        document.cookie = expired + '; Domain=' + location.hostname
      }
    } catch {
      // Storage restrictions can block cookie writes even when cookieEnabled is true.
    }
  }

  function notifyFrame() {
    frame?.contentWindow?.postMessage(accepted ? 'analytics-accepted' : 'analytics-default', location.origin)
  }

  function update(enabled, allowCookies, hasCookie = false) {
    const newlyAccepted = allowCookies && !accepted
    accepted = allowCookies
    if (!enabled) {
      frame?.remove()
      frame = null
      stopClarity()
      if (navigator.cookieEnabled) clearCookies()
    } else if (!frame) {
      // Isolate Google's automatic measurement from gameplay. Only send the site preference.
      frame = document.createElement('iframe')
      frame.hidden = true
      frame.referrerPolicy = 'no-referrer'
      frame.src = site + 'analytics.html'
      frame.onload = notifyFrame
      document.body.append(frame)
      startClarity()
    } else if (newlyAccepted) {
      notifyFrame()
    }

    state.textContent = enabled ? 'Analytics on' : 'Analytics off'
    toggle.textContent = enabled ? 'Turn off' : 'Turn on with analytics cookies'
    cookies.hidden = !enabled || accepted || hasCookie
  }

  function sync() {
    if (storageBlocked) return
    if (privateMode) {
      note.textContent = 'Your browser privacy settings keep analytics off.'
      toggle.hidden = true
      update(false, false)
      return
    }
    let value, hasCookie
    try {
      value = localStorage.getItem(preference)
      hasCookie = value !== '1' && document.cookie.split('; ').some((c) => c.startsWith(gaCookie + '='))
    } catch {
      return unavailable()
    }
    update(value !== '1', value === '0', hasCookie)
  }

  function unavailable() {
    storageBlocked = true
    note.textContent = 'Analytics is off because your browser could not save the preference.'
    toggle.hidden = true
    update(false, false)
  }

  function choose(enabled) {
    try {
      localStorage.setItem(preference, enabled ? '0' : '1')
    } catch {
      unavailable()
      return
    }
    sync()
    close()
  }

  privacy.hidden = false
  privacy.onclick = () => {
    sync()
    open()
  }
  toggle.onclick = () => choose(!frame)
  cookies.onclick = () => choose(true)
  window.addEventListener('storage', (event) => {
    if (event.key === preference || event.key === null) sync()
  })
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) sync()
  })
  window.addEventListener('hashchange', () => {
    if (location.hash) stopClarity()
  })
  sync()
}
