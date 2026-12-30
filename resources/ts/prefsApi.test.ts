import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PrefsApi } from './prefsApi'

const URL = '/api/admin/mascot_prefs'
const ok = (prefs: unknown): Response =>
  new Response(JSON.stringify({ success: true, payload: { prefs } }), { status: 200, headers: { 'Content-Type': 'application/json' } })

let fetchMock: ReturnType<typeof vi.fn>

function lastCall(): { url: string; init: RequestInit & { headers: Record<string, string> } } {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit & { headers: Record<string, string> }]
  return { url, init }
}

beforeEach(() => {
  fetchMock = vi.fn(async () => ok({ enabled: true }))
  vi.stubGlobal('fetch', fetchMock)
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
  document.head.querySelector('meta[name="csrf-token"]')?.remove()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('PrefsApi', () => {
  it('reads the settings with the session, in the panel language, with no token', async () => {
    const prefs = await new PrefsApi(URL, () => 'ru').get()

    expect(prefs).toEqual({ enabled: true })
    const { url, init } = lastCall()
    expect(url).toBe(`${URL}/show`)
    expect(init.method).toBe('GET')
    expect(init.credentials).toBe('same-origin')
    expect(init.headers).toMatchObject({ Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-Admin-Locale': 'ru' })
    expect(init.headers).not.toHaveProperty('X-XSRF-TOKEN')
    expect(init.headers).not.toHaveProperty('Content-Type')
    expect(init.body).toBeUndefined()
  })

  it('writes JSON with the token from the cookie, decoded', async () => {
    document.cookie = 'XSRF-TOKEN=abc%3Ddef'
    await new PrefsApi(URL, () => 'en').put({ quiet: true, dnd_until: 5 })

    const { url, init } = lastCall()
    expect(url).toBe(`${URL}/update`)
    expect(init.method).toBe('PUT')
    expect(init.headers['X-XSRF-TOKEN']).toBe('abc=def')
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(init.body as string)).toEqual({ quiet: true, dnd_until: 5 })
  })

  it("falls back to the page's meta token when there is no cookie", async () => {
    const meta = document.createElement('meta')
    meta.name = 'csrf-token'
    meta.content = 'meta-token'
    document.head.append(meta)
    await new PrefsApi(URL, () => 'en').put({ paused: true })
    expect(lastCall().init.headers['X-CSRF-TOKEN']).toBe('meta-token')
    expect(lastCall().init.headers).not.toHaveProperty('X-XSRF-TOKEN')
  })

  it('sends no token header when it has none, and still tries', async () => {
    const prefs = await new PrefsApi(URL, () => 'en').put({ paused: true })
    expect(prefs).toEqual({ enabled: true })
    expect(Object.keys(lastCall().init.headers).some((name) => /csrf/i.test(name))).toBe(false)
  })

  it('does not choke on a cookie that is not valid percent-encoding', async () => {
    document.cookie = 'XSRF-TOKEN=%E0%A4%A'
    const prefs = await new PrefsApi(URL, () => 'en').put({ paused: true })
    expect(prefs).toEqual({ enabled: true })
    expect(lastCall().init.headers).not.toHaveProperty('X-XSRF-TOKEN')
  })

  it('answers null for every kind of failure, and never throws', async () => {
    const api = new PrefsApi(URL, () => 'en')
    for (const status of [401, 403, 419, 422, 500]) {
      fetchMock.mockResolvedValueOnce(new Response('{}', { status }))
      expect(await api.put({ quiet: true }), String(status)).toBeNull()
    }
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    expect(await api.get()).toBeNull()
    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 200 }))
    expect(await api.get()).toBeNull()
  })

  it('answers null when the body is not the panel\'s envelope', async () => {
    const api = new PrefsApi(URL, () => 'en')
    for (const body of ['null', '[]', '{}', '{"payload":null}', '{"payload":{"prefs":[]}}', '{"payload":{"prefs":"x"}}']) {
      fetchMock.mockResolvedValueOnce(new Response(body, { status: 200 }))
      expect(await api.get(), body).toBeNull()
    }
  })

  it('reads the language when it is asked, not when it was built', async () => {
    let locale = 'en'
    const api = new PrefsApi(URL, () => locale)
    locale = 'de'
    await api.get()
    expect(lastCall().init.headers['X-Admin-Locale']).toBe('de')
  })
})
