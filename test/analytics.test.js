import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const origin = 'https://hassanraza-ai.github.io'
const site = '/not_gta6/'
const html = readFileSync(new URL('../src/analytics.html', import.meta.url), 'utf8')
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1]

// Exercise the isolated Google tag loader without contacting a vendor or creating test visits.
function frame(pathname = site) {
  const parent = { location: { pathname } }
  const scripts = []
  let receive
  const window = {
    addEventListener(type, fn) {
      if (type === 'message') receive = fn
    },
  }
  runInNewContext(script, {
    window, parent, top: parent, location: { origin },
    document: {
      head: { append: (tag) => scripts.push(tag.src) },
      createElement: () => ({}),
    },
    history: { replaceState: (state, title, path) => assert.equal(path, site) },
  })
  return {
    scripts,
    send: (data, overrides) => receive({ source: parent, origin, data, ...overrides }),
    commands: () => window.dataLayer || [],
  }
}

test('the helper ignores unsolicited messages and other projects on the shared domain', () => {
  const helper = frame()
  helper.send('analytics-default', { origin: 'https://other.github.io' })
  helper.send('analytics-default', { source: {} })
  helper.send('unrecognized')
  assert.equal(helper.scripts.length, 0)
  const otherSite = frame('/another-site/')
  otherSite.send('analytics-accepted')
  assert.equal(otherSite.scripts.length, 0)
})

test('the canonical page is measured once, with advertising off and regional consent defaults', () => {
  const helper = frame(site + 'index.html')
  helper.send('analytics-default')
  helper.send('analytics-default')
  helper.send('analytics-accepted')
  assert.deepEqual(helper.scripts, ['https://www.googletagmanager.com/gtag/js?id=G-SHWY9FXZK6'])
  const commands = helper.commands()
  const configs = commands.filter((cmd) => cmd[0] === 'config')
  assert.equal(configs.length, 1)
  assert.equal(configs[0][2].page_location, origin + site)
  assert.equal(configs[0][2].page_referrer, '')
  assert.equal(configs[0][2].allow_google_signals, false)
  const defaults = commands.filter((cmd) => cmd[1] === 'default').map((cmd) => cmd[2])
  assert.ok(defaults.some((rule) => rule.region?.includes('GB') && rule.analytics_storage === 'denied'))
  assert.ok(defaults.some((rule) => rule.ad_storage === 'denied' && rule.ad_personalization === 'denied'))
  assert.equal(commands.at(-1)[1], 'update')
  assert.equal(commands.at(-1)[2].analytics_storage, 'granted')
})
