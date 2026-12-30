import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PrefsModel, serverState, type PrefsView, type PrefsWriter, type ServerState } from './prefs'
import type { PrefsPatch, ServerPrefs } from './prefsApi'
import { loadPrefs, type LocalPrefs } from './storage'

const NONE: LocalPrefs = { quiet: null, paused: null, hidden: null, corner: null, seen: [] }
const SERVER: ServerState = { enabled: true, quiet: false, paused: false, corner: 'bottom-right', seen: [] }

interface Rig {
  model: PrefsModel
  views: PrefsView[]
  saved: LocalPrefs[]
  put: ReturnType<typeof vi.fn>
}

/** A writer that answers as the server does: it applies the patch to what it holds. */
function rig(options: { api?: PrefsWriter | null; server?: Partial<ServerState>; local?: Partial<LocalPrefs>; quietForced?: boolean; locked?: boolean } = {}): Rig {
  const held: ServerPrefs = { enabled: true, quiet: false, paused: false, corner: 'bottom-right', seen: [] }
  const put = vi.fn(async (patch: PrefsPatch) => {
    Object.assign(held, patch)
    return { ...held }
  })
  const views: PrefsView[] = []
  const saved: LocalPrefs[] = []
  const api = options.api === undefined ? { put } : options.api
  const model = new PrefsModel({
    api,
    server: { ...SERVER, ...options.server },
    quietForced: options.quietForced ?? false,
    locked: options.locked ?? false,
    local: { ...NONE, ...options.local },
    onChange: (view) => views.push(view),
    save: (prefs) => saved.push({ ...prefs, seen: [...prefs.seen] }),
  })
  return { model, views, saved, put }
}

beforeEach(() => localStorage.clear())

describe('the view', () => {
  it('is what the server says while the person has no choice of their own', () => {
    expect(rig().model.view()).toEqual({ quiet: false, paused: false, hidden: false })
    expect(rig({ server: { quiet: true, paused: true, enabled: false } }).model.view()).toEqual({ quiet: true, paused: true, hidden: true })
  })

  it('lets the choice in the browser win, "no" included', () => {
    const { model } = rig({ server: { quiet: true, paused: true, enabled: false }, local: { quiet: false, paused: false, hidden: false } })
    expect(model.view()).toEqual({ quiet: false, paused: false, hidden: false })
  })

  it('ignores the quiet choice kept in the browser when the settings are locked', () => {
    const { model } = rig({ locked: true, api: null, server: { quiet: false }, local: { quiet: true, paused: true } })
    expect(model.canQuiet).toBe(false)
    expect(model.view()).toEqual({ quiet: false, paused: true, hidden: false })
  })

  it('is quiet whatever else is said when the administrator has silenced the mascot', () => {
    const { model } = rig({ quietForced: true, local: { quiet: false } })
    expect(model.view().quiet).toBe(true)
    expect(model.canQuiet).toBe(false)
  })
})

describe('a choice with a server behind it', () => {
  it('shows at once, goes to the server, and leaves nothing in the browser once taken', async () => {
    const { model, views, saved, put } = rig()

    model.toggle('paused')
    expect(views.at(-1)).toEqual({ quiet: false, paused: true, hidden: false })
    expect(put).not.toHaveBeenCalledWith(expect.anything(), undefined)

    await model.settled()
    expect(put).toHaveBeenCalledWith({ paused: true })
    expect(model.view().paused).toBe(true)
    // The server holds it now, so the browser has no choice of its own left.
    expect(saved.at(-1)).toMatchObject({ paused: null })
  })

  it('keeps the choice in the browser, without an error, when the server refuses', async () => {
    const { model, saved } = rig({ api: { put: async () => null } })

    model.toggle('quiet')
    await model.settled()

    expect(model.view().quiet).toBe(true)
    expect(saved.at(-1)).toMatchObject({ quiet: true })
  })

  it('writes the choices one after another, in the order they were made', async () => {
    const order: string[] = []
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => (release = resolve))
    const api: PrefsWriter = {
      async put(patch) {
        order.push(`start ${JSON.stringify(patch)}`)
        if ('paused' in patch) await gate
        order.push(`end ${JSON.stringify(patch)}`)
        return { enabled: true, quiet: patch.quiet ?? false, paused: patch.paused ?? false }
      },
    }
    const { model } = rig({ api })

    model.toggle('paused')
    model.toggle('quiet')
    await Promise.resolve()
    expect(order).toEqual(['start {"paused":true}'])

    release()
    await model.settled()
    expect(order).toEqual(['start {"paused":true}', 'end {"paused":true}', 'start {"quiet":true}', 'end {"quiet":true}'])
  })

  it('does not wipe a newer choice when the older one comes back', async () => {
    const answers: Array<(value: ServerPrefs) => void> = []
    const api: PrefsWriter = { put: () => new Promise((resolve) => answers.push(resolve)) }
    const { model } = rig({ api })

    model.toggle('quiet')
    model.toggle('quiet')
    expect(model.view().quiet).toBe(false)

    await vi.waitFor(() => expect(answers).toHaveLength(1))
    answers[0]?.({ enabled: true, quiet: true, paused: false })
    // The second write starts only when the first has been answered.
    await vi.waitFor(() => expect(answers).toHaveLength(2))
    // The first answer says "quiet", but the person has since said "not quiet": that choice stands.
    expect(model.view().quiet).toBe(false)

    answers[1]?.({ enabled: true, quiet: false, paused: false })
    await model.settled()
    expect(model.view().quiet).toBe(false)
  })

  it('hides by turning the server flag off, and shows by turning it on, at once', async () => {
    const { model, put } = rig()

    model.setHidden(true)
    expect(model.view().hidden).toBe(true)
    await model.settled()
    expect(put).toHaveBeenLastCalledWith({ enabled: false })
    expect(model.view().hidden).toBe(true)

    model.setHidden(false)
    // Before the server has answered, the person's "show" already counts.
    expect(model.view().hidden).toBe(false)
    await model.settled()
    expect(put).toHaveBeenLastCalledWith({ enabled: true })
    expect(model.view().hidden).toBe(false)
  })

  it('keeps a hide the server refused, so it holds after a reload', async () => {
    const { model, saved } = rig({ api: { put: async () => null } })
    model.setHidden(true)
    await model.settled()
    expect(saved.at(-1)).toMatchObject({ hidden: true })
  })

  it('refuses to change the phrases for the person when the settings are locked', async () => {
    const { model, put, views, saved } = rig({ locked: true, api: null })
    model.toggle('quiet')
    await model.settled()
    expect(put).not.toHaveBeenCalled()
    expect(views).toEqual([])
    expect(saved).toEqual([])
  })

  it('refuses to switch the phrases on for the person when the administrator has silenced them', async () => {
    const { model, put, views } = rig({ quietForced: true })
    model.toggle('quiet')
    await model.settled()
    expect(put).not.toHaveBeenCalled()
    expect(views).toEqual([])
  })
})

describe('a choice with no server (a guest, or locked settings)', () => {
  it('lives in the browser only', async () => {
    const { model, saved, views } = rig({ api: null })
    expect(model.remote).toBe(false)

    model.toggle('paused')
    model.setHidden(true)
    await model.settled()

    expect(model.view()).toEqual({ quiet: false, paused: true, hidden: true })
    expect(saved.at(-1)).toMatchObject({ paused: true, hidden: true })
    expect(views).toHaveLength(2)
  })

  it('writes to the real storage by default', () => {
    const model = new PrefsModel({ api: null, server: SERVER, quietForced: false, locked: false, local: NONE, onChange: () => undefined })
    model.toggle('quiet')
    expect(loadPrefs().quiet).toBe(true)
  })
})

describe('hints', () => {
  it('keeps a seen hint in the browser at once and tells the server', async () => {
    const { model, saved, put } = rig()
    expect(model.isSeen('search')).toBe(false)

    model.markSeen('search')
    expect(model.isSeen('search')).toBe(true)
    expect(saved.at(-1)?.seen).toEqual(['search'])
    await model.settled()
    expect(put).toHaveBeenCalledWith({ seen: ['search'] })
  })

  it('leaves nothing in the browser once the server holds the hint, so that the next person of this browser gets it', async () => {
    const { model, saved } = rig()
    model.markSeen('search')
    await model.settled()

    expect(saved.at(-1)?.seen).toEqual([])
    expect(model.isSeen('search')).toBe(true)
  })

  it('keeps the hint in the browser when the server refuses', async () => {
    const { model, saved } = rig({ api: { put: async () => null } })
    model.markSeen('search')
    await model.settled()

    expect(saved.at(-1)?.seen).toEqual(['search'])
    expect(model.isSeen('search')).toBe(true)
  })

  it('knows a hint the server has already recorded, and does not write it again', () => {
    const { model, put, saved } = rig({ server: { seen: ['search'] } })
    expect(model.isSeen('search')).toBe(true)
    model.markSeen('search')
    expect(put).not.toHaveBeenCalled()
    expect(saved).toEqual([])
  })

  it('marks a hint with no server too, in the browser', () => {
    const { model, saved, put } = rig({ api: null })
    model.markSeen('search')
    expect(model.isSeen('search')).toBe(true)
    expect(saved.at(-1)?.seen).toEqual(['search'])
    expect(put).not.toHaveBeenCalled()
  })
})

describe('do not disturb', () => {
  it('goes to the server', async () => {
    const { model, put } = rig()
    await model.suspendUntil(1_800_000_000_000)
    expect(put).toHaveBeenCalledWith({ dnd_until: 1_800_000_000_000 })
  })

  it('tells the server there is none now', async () => {
    const { model, put } = rig()
    await model.suspendUntil(null)
    expect(put).toHaveBeenCalledWith({ dnd_until: null })
  })

  it('has nothing to write to without a server', async () => {
    const { model, put } = rig({ api: null })
    await expect(model.suspendUntil(1)).resolves.toBeUndefined()
    expect(put).not.toHaveBeenCalled()
  })
})

describe('reload', () => {
  it('takes what the server holds now and tells the listener', () => {
    const { model, views } = rig()
    model.reload({ api: null, server: { enabled: false, quiet: true, paused: false, corner: 'bottom-right', seen: [] }, quietForced: true, locked: false })

    expect(model.view()).toEqual({ quiet: true, paused: false, hidden: true })
    expect(model.remote).toBe(false)
    expect(model.canQuiet).toBe(false)
    expect(views).toHaveLength(1)
  })
})

describe('reload for a locked panel', () => {
  it('takes the quiet choice away from the person', () => {
    const { model } = rig({ local: { quiet: true } })
    expect(model.view().quiet).toBe(true)
    model.reload({ api: null, server: { enabled: true, quiet: false, paused: false, corner: 'bottom-right', seen: [] }, quietForced: false, locked: true })
    expect(model.canQuiet).toBe(false)
    expect(model.view().quiet).toBe(false)
  })
})

describe('serverState', () => {
  it('reads what the server sends, with a default for the rest', () => {
    expect(serverState({ enabled: false, quiet: true, paused: true, corner: 'top-left', seen: ['search', 3] })).toEqual({
      enabled: false,
      quiet: true,
      paused: true,
      corner: 'top-left',
      seen: ['search'],
    })
    expect(serverState({}, true)).toEqual({ enabled: true, quiet: true, paused: false, corner: 'bottom-right', seen: [] })
    expect(serverState({ seen: 'x' })).toMatchObject({ seen: [] })
  })

  it('keeps the corner it had when the server names none or one that does not exist', () => {
    expect(serverState({}, false, 'top-right').corner).toBe('top-right')
    expect(serverState({ corner: 'middle' }, false, 'top-right').corner).toBe('top-right')
    expect(serverState({ corner: null }).corner).toBe('bottom-right')
  })
})

describe('the corner', () => {
  it("is the server's until the person drags the mascot, and then the person's own", () => {
    expect(rig().model.corner).toBe('bottom-right')
    expect(rig({ server: { corner: 'top-left' } }).model.corner).toBe('top-left')
    expect(rig({ server: { corner: 'top-left' }, local: { corner: 'top-right' } }).model.corner).toBe('top-right')
  })

  it("shows a drop at once and gives the browser's copy up once the server has the same corner", async () => {
    const { model, views, saved, put } = rig()
    model.setCorner('top-left')

    expect(model.corner).toBe('top-left')
    expect(views).toHaveLength(1)
    await model.settled()

    expect(put).toHaveBeenCalledExactlyOnceWith({ corner: 'top-left' })
    expect(model.corner).toBe('top-left')
    expect(saved.at(-1)?.corner).toBeNull()
  })

  it('keeps the drop in the browser when the server does not take it', async () => {
    const { model, saved } = rig({ api: { put: async () => null } })
    model.setCorner('top-right')
    await model.settled()

    expect(model.corner).toBe('top-right')
    expect(saved.at(-1)?.corner).toBe('top-right')
  })

  it('keeps the drop in the browser alone when there is no server to write to', () => {
    const { model, saved, put } = rig({ api: null })
    model.setCorner('bottom-left')

    expect(model.corner).toBe('bottom-left')
    expect(saved.at(-1)?.corner).toBe('bottom-left')
    expect(put).not.toHaveBeenCalled()
  })

  it('does nothing for the corner the mascot already stands in', () => {
    const { model, views, put } = rig()
    model.setCorner('bottom-right')

    expect(views).toHaveLength(0)
    expect(put).not.toHaveBeenCalled()
  })

  it('ends with the last drop when two follow each other', async () => {
    const { model, saved, put } = rig()
    model.setCorner('top-left')
    model.setCorner('top-right')
    await model.settled()

    expect(put.mock.calls.map(([patch]) => patch)).toEqual([{ corner: 'top-left' }, { corner: 'top-right' }])
    expect(model.corner).toBe('top-right')
    expect(saved.at(-1)?.corner).toBeNull()
  })

  it('belongs to the administrator on a locked panel: no move, and a corner kept earlier does not count', () => {
    const { model, views, put } = rig({ locked: true, api: null, server: { corner: 'top-left' }, local: { corner: 'top-right' } })
    expect(model.canMove).toBe(false)
    expect(model.corner).toBe('top-left')

    model.setCorner('bottom-left')
    expect(model.corner).toBe('top-left')
    expect(views).toHaveLength(0)
    expect(put).not.toHaveBeenCalled()
  })

  it("gives up a drop the server refused once the person saves another corner on the screen", async () => {
    const { model, saved } = rig({ api: { put: async () => null } })
    model.setCorner('top-right')
    await model.settled()
    expect(model.corner).toBe('top-right')

    model.reload({ api: null, server: { ...SERVER, corner: 'top-left' }, quietForced: false, locked: false }, true)

    expect(model.corner).toBe('top-left')
    expect(saved.at(-1)?.corner).toBeNull()
  })

  it('keeps a drop the server refused when the screen is saved with the corner it showed', async () => {
    const { model } = rig({ api: { put: async () => null } })
    model.setCorner('top-right')
    await model.settled()

    model.reload({ api: null, server: SERVER, quietForced: false, locked: false }, true)

    expect(model.corner).toBe('top-right')
  })

  it("keeps the browser's copy over a reload for another reason, and a lock taken later hides it", () => {
    const { model } = rig({ local: { corner: 'top-right' } })
    model.reload({ api: null, server: { ...SERVER, corner: 'top-left' }, quietForced: false, locked: false })
    expect(model.corner).toBe('top-right')

    model.reload({ api: null, server: { ...SERVER, corner: 'top-left' }, quietForced: false, locked: true })
    expect(model.corner).toBe('top-left')
  })
})
