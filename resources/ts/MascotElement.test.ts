import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Corner } from './config'
import { defineMascotElement, type MascotElement, type MountOptions } from './MascotElement'
import type { MenuItemSpec } from './menuItems'
import { ballPack } from './pack'

const LABELS = {
  open: 'Mascot menu',
  pause: 'Pause',
  quiet: 'Quiet',
  dndHour: 'Do not disturb for an hour',
  dndDay: 'Do not disturb until the end of the day',
  settings: 'Settings',
  hide: 'Hide',
  show: 'Show',
}

const docs: MenuItemSpec = { id: 'docs', label: 'Documentation', kind: 'link', href: '/docs', newTab: false }
const blank: MenuItemSpec = { id: 'wiki', label: 'Wiki', kind: 'link', href: 'https://example.com/wiki', newTab: true }
const report: MenuItemSpec = { id: 'report', label: 'Report a problem', kind: 'event', href: null, newTab: false }

function options(items: readonly MenuItemSpec[]): MountOptions {
  return {
    pack: ballPack,
    corner: 'bottom-right',
    size: 'm',
    labels: LABELS,
    prefs: { quiet: false, paused: false, hidden: false },
    items,
  }
}

function mounted(items: readonly MenuItemSpec[]): MascotElement {
  defineMascotElement()
  const element = document.createElement('admin-mascot') as MascotElement
  document.body.append(element)
  element.mount(options(items))
  return element
}

const menuOf = (element: MascotElement): HTMLElement => element.shadowRoot?.querySelector('.menu') as HTMLElement
const byId = (element: MascotElement, id: string): HTMLElement =>
  element.shadowRoot?.querySelector(`[data-testid="${id}"]`) as HTMLElement
/** The items a person can reach: the ones the element has not hidden. */
const orderOf = (element: MascotElement): string[] =>
  Array.from(menuOf(element).children)
    .filter((node) => !(node as HTMLElement).hidden)
    .map((node) => node.getAttribute('data-testid') ?? '')

function openMenu(element: MascotElement): void {
  byId(element, 'mascot-menu-button').click()
}

function press(element: MascotElement, key: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  menuOf(element).dispatchEvent(event)
  return event
}

beforeEach(() => {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => window.setTimeout(() => cb(0), 0)
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('the menu without project items', () => {
  it('keeps the three built-in items and no divider', () => {
    const element = mounted([])
    expect(orderOf(element)).toEqual(['mascot-menu-pause', 'mascot-menu-quiet', 'mascot-menu-hide'])
  })
})

describe('the menu with project items', () => {
  it('puts the project items first, then a divider, then the built-in items', () => {
    const element = mounted([docs, report])
    expect(orderOf(element)).toEqual([
      'mascot-menu-item-docs',
      'mascot-menu-item-report',
      'mascot-menu-separator',
      'mascot-menu-pause',
      'mascot-menu-quiet',
      'mascot-menu-hide',
    ])
    expect(byId(element, 'mascot-menu-separator').getAttribute('role')).toBe('separator')
  })

  it('draws a link as an anchor and an event item as a button', () => {
    const element = mounted([docs, blank, report])
    const same = byId(element, 'mascot-menu-item-docs') as HTMLAnchorElement
    expect(same.tagName).toBe('A')
    expect(same.getAttribute('href')).toBe('/docs')
    expect(same.getAttribute('role')).toBe('menuitem')
    expect(same.hasAttribute('target')).toBe(false)

    const tab = byId(element, 'mascot-menu-item-wiki') as HTMLAnchorElement
    expect(tab.target).toBe('_blank')
    expect(tab.rel).toBe('noopener noreferrer')

    const button = byId(element, 'mascot-menu-item-report') as HTMLButtonElement
    expect(button.tagName).toBe('BUTTON')
    expect(button.type).toBe('button')
    expect(button.getAttribute('role')).toBe('menuitem')
  })

  it('sets a label as text, never as markup', () => {
    const hostile: MenuItemSpec = { ...report, id: 'x', label: '<img src=x onerror="window.__pwned=1">Hi' }
    const element = mounted([hostile])
    const item = byId(element, 'mascot-menu-item-x')
    expect(item.textContent).toBe('<img src=x onerror="window.__pwned=1">Hi')
    expect(item.querySelector('img')).toBeNull()
  })

  it('reports the id of an event item, closes the menu and returns the focus', () => {
    const element = mounted([report])
    const chosen: string[] = []
    element.onSelect = (id) => chosen.push(id)

    openMenu(element)
    expect(menuOf(element).hidden).toBe(false)
    byId(element, 'mascot-menu-item-report').click()

    expect(chosen).toEqual(['report'])
    expect(menuOf(element).hidden).toBe(true)
  })

  it('closes the menu when a link is chosen and does not call onSelect', () => {
    const element = mounted([docs])
    const onSelect = vi.fn()
    element.onSelect = onSelect

    openMenu(element)
    const link = byId(element, 'mascot-menu-item-docs')
    link.addEventListener('click', (event) => event.preventDefault())
    link.click()

    expect(menuOf(element).hidden).toBe(true)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('leaves the built-in actions as they were', () => {
    const element = mounted([report])
    const actions: string[] = []
    element.onAction = (action) => actions.push(action)
    openMenu(element)
    byId(element, 'mascot-menu-pause').click()
    byId(element, 'mascot-menu-hide').click()
    expect(actions).toEqual(['pause', 'hide'])
  })

  it('opens on the first project item and walks past the divider with the arrow keys', () => {
    const element = mounted([docs, report])
    openMenu(element)
    const active = () => element.shadowRoot?.activeElement?.getAttribute('data-testid')

    expect(active()).toBe('mascot-menu-item-docs')
    press(element, 'ArrowDown')
    expect(active()).toBe('mascot-menu-item-report')
    press(element, 'ArrowDown')
    expect(active()).toBe('mascot-menu-pause')
    press(element, 'ArrowUp')
    expect(active()).toBe('mascot-menu-item-report')
    press(element, 'End')
    expect(active()).toBe('mascot-menu-hide')
    press(element, 'ArrowDown')
    expect(active()).toBe('mascot-menu-item-docs')
    press(element, 'Home')
    expect(active()).toBe('mascot-menu-item-docs')
  })

  it('activates a link with Space as well as Enter', () => {
    const element = mounted([docs])
    openMenu(element)
    const link = byId(element, 'mascot-menu-item-docs')
    const clicked = vi.fn((event: Event) => event.preventDefault())
    link.addEventListener('click', clicked)

    // The page must not scroll under the menu, so the key press is taken.
    expect(press(element, ' ').defaultPrevented).toBe(true)
    expect(clicked).toHaveBeenCalledTimes(1)
  })

  it('leaves Space alone on an event item: the button answers it itself', () => {
    const element = mounted([report])
    openMenu(element)
    expect(press(element, ' ').defaultPrevented).toBe(false)
  })

  it('closes on Escape and puts the focus back on the character', () => {
    const element = mounted([report])
    openMenu(element)
    press(element, 'Escape')
    expect(menuOf(element).hidden).toBe(true)
    expect(element.shadowRoot?.activeElement?.getAttribute('data-testid')).toBe('mascot-menu-button')
  })
})

describe('setItems', () => {
  it('replaces the project items and keeps one divider', () => {
    const element = mounted([docs])
    element.setItems([report, blank])
    expect(orderOf(element).slice(0, 4)).toEqual([
      'mascot-menu-item-report',
      'mascot-menu-item-wiki',
      'mascot-menu-separator',
      'mascot-menu-pause',
    ])
    expect(element.shadowRoot?.querySelectorAll('[data-testid="mascot-menu-separator"]')).toHaveLength(1)
  })

  it('takes the items and the divider away with an empty list', () => {
    const element = mounted([docs, report])
    element.setItems([])
    expect(orderOf(element)).toEqual(['mascot-menu-pause', 'mascot-menu-quiet', 'mascot-menu-hide'])
  })
})

describe('capabilities', () => {
  const full = { quiet: true, dnd: true, settingsHref: '/admin/screens/mascot' }

  it('offers the quiet item only, by default: nothing that needs the server', () => {
    const element = mounted([])
    expect(byId(element, 'mascot-menu-dnd-hour').hidden).toBe(true)
    expect(byId(element, 'mascot-menu-dnd-day').hidden).toBe(true)
    expect(byId(element, 'mascot-menu-settings').hidden).toBe(true)
    expect(byId(element, 'mascot-menu-quiet').hidden).toBe(false)
  })

  it('shows every built-in item, in order, when the person can use them all', () => {
    const element = mounted([])
    element.setCapabilities(full)
    expect(orderOf(element)).toEqual([
      'mascot-menu-pause',
      'mascot-menu-quiet',
      'mascot-menu-dnd-hour',
      'mascot-menu-dnd-day',
      'mascot-menu-settings',
      'mascot-menu-hide',
    ])
    expect(byId(element, 'mascot-menu-settings').getAttribute('href')).toBe('/admin/screens/mascot')
  })

  it('takes the quiet item away when the administrator has silenced the mascot', () => {
    const element = mounted([])
    element.setCapabilities({ ...full, quiet: false })
    expect(orderOf(element)).not.toContain('mascot-menu-quiet')
  })

  it('takes the settings link away with its address, and brings it back', () => {
    const element = mounted([])
    element.setCapabilities(full)
    element.setCapabilities({ ...full, settingsHref: null })
    const link = byId(element, 'mascot-menu-settings')
    expect(link.hidden).toBe(true)
    expect(link.hasAttribute('href')).toBe(false)

    element.setCapabilities(full)
    expect(link.hidden).toBe(false)
    expect(link.getAttribute('href')).toBe('/admin/screens/mascot')
  })

  it('walks the arrow keys over the visible items only', () => {
    const element = mounted([])
    openMenu(element)
    const active = () => element.shadowRoot?.activeElement?.getAttribute('data-testid')
    expect(active()).toBe('mascot-menu-pause')
    press(element, 'ArrowDown')
    press(element, 'ArrowDown')
    expect(active()).toBe('mascot-menu-hide')
  })

  it('reports the do not disturb choices and closes the menu', () => {
    const element = mounted([])
    element.setCapabilities(full)
    const actions: string[] = []
    element.onAction = (action) => actions.push(action)

    openMenu(element)
    byId(element, 'mascot-menu-dnd-hour').click()
    expect(menuOf(element).hidden).toBe(true)

    openMenu(element)
    byId(element, 'mascot-menu-dnd-day').click()
    expect(actions).toEqual(['dnd-hour', 'dnd-day'])
    expect(menuOf(element).hidden).toBe(true)
  })

  it('closes the menu when the settings link is chosen', () => {
    const element = mounted([])
    element.setCapabilities(full)
    openMenu(element)
    const link = byId(element, 'mascot-menu-settings')
    link.addEventListener('click', (event) => event.preventDefault())
    link.click()
    expect(menuOf(element).hidden).toBe(true)
  })
})

describe('naturalBox', () => {
  const rectOf = (bottom: number): DOMRect => ({
    left: 1192, right: 1264, top: bottom - 72, bottom, width: 72, height: 72, x: 1192, y: bottom - 72, toJSON: () => ({}),
  })

  beforeEach(() => {
    Object.defineProperty(document.documentElement, 'clientHeight', { value: 700, configurable: true })
  })

  afterEach(() => {
    Reflect.deleteProperty(document.documentElement, 'clientHeight')
  })

  it('is the place with no lift, whatever the step is caught at', () => {
    const element = mounted([])
    element.setLift(52)
    // Halfway through the 0.2s transition the rectangle is neither here nor there.
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(rectOf(650))

    expect(element.naturalBox()).toEqual({ left: 1192, right: 1264, top: 612, bottom: 684 })
  })

  it('is null for a corner at the top and for a character that is not drawn', () => {
    const element = mounted([])
    element.setCorner('top-left')
    expect(element.naturalBox()).toBeNull()

    element.setCorner('bottom-right')
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ ...rectOf(0), width: 0, height: 0 })
    expect(element.naturalBox()).toBeNull()
  })
})

describe('the corner and the size', () => {
  it('follows a new corner and size', () => {
    const element = mounted([])
    element.setCorner('top-left')
    element.setSize('l')
    expect(element.getAttribute('data-corner')).toBe('top-left')
    expect(element.getAttribute('data-size')).toBe('l')
  })
})

describe("an error in the element's own handlers", () => {
  it('goes to onError and not to the page', () => {
    const element = mounted([])
    const failures: unknown[] = []
    element.onError = (error) => failures.push(error)
    element.onAction = () => {
      throw new Error('boom')
    }
    openMenu(element)
    expect(() => byId(element, 'mascot-menu-pause').click()).not.toThrow()
    expect(failures).toHaveLength(1)
    expect((failures[0] as Error).message).toBe('boom')
  })

  it('reaches the page when nobody listens, so a plain use of the element still shows its bugs', () => {
    const element = mounted([])
    element.onAction = () => {
      throw new Error('boom')
    }
    openMenu(element)
    expect(() => byId(element, 'mascot-menu-pause').click()).toThrow('boom')
  })
})

/** A click as a pointer makes it: `detail` counts the clicks, and is 0 for the keyboard's Enter and Space. */
function click(element: MascotElement, detail = 1): void {
  byId(element, 'mascot-menu-button').dispatchEvent(new MouseEvent('click', { bubbles: true, detail }))
}

describe('the series of three clicks (R-26)', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 11, 30, 10, 0, 0) }))
  afterEach(() => vi.useRealTimers())

  const poked = (): { element: MascotElement; poke: ReturnType<typeof vi.fn> } => {
    const element = mounted([])
    const poke = vi.fn()
    element.onPoke = poke
    element.setPoke(true)
    return { element, poke }
  }

  it('answers the third click within a moment, and leaves the menu shut', () => {
    const { element, poke } = poked()
    click(element)
    expect(menuOf(element).hidden).toBe(false)
    click(element)
    expect(menuOf(element).hidden).toBe(true)
    expect(poke).not.toHaveBeenCalled()
    click(element)
    expect(poke).toHaveBeenCalledTimes(1)
    expect(menuOf(element).hidden).toBe(true)
  })

  it('does not count clicks that are spread over more than a moment', () => {
    const { element, poke } = poked()
    click(element)
    vi.advanceTimersByTime(800)
    click(element)
    vi.advanceTimersByTime(800)
    click(element)
    expect(poke).not.toHaveBeenCalled()
  })

  it('starts the count again after a series', () => {
    const { element, poke } = poked()
    for (let i = 0; i < 6; i++) click(element)
    expect(poke).toHaveBeenCalledTimes(2)
  })

  it('never counts the keyboard: Enter and Space make a click with no pointer', () => {
    const { element, poke } = poked()
    for (let i = 0; i < 3; i++) click(element, 0)
    expect(poke).not.toHaveBeenCalled()
    expect(menuOf(element).hidden).toBe(false)
  })

  it('counts nothing and works as the first release did while the counting is off', () => {
    const element = mounted([])
    const poke = vi.fn()
    element.onPoke = poke
    for (let i = 0; i < 3; i++) click(element)
    expect(poke).not.toHaveBeenCalled()
    expect(menuOf(element).hidden).toBe(false)

    element.setPoke(true)
    element.setPoke(false)
    click(element)
    click(element)
    click(element)
    expect(poke).not.toHaveBeenCalled()
  })

  it('forgets the clicks made before the counting was switched off', () => {
    const { element, poke } = poked()
    click(element)
    click(element)
    element.setPoke(false)
    element.setPoke(true)
    click(element)
    expect(poke).not.toHaveBeenCalled()
  })
})

describe('the bubble: a line for the announcer and a line for decoration (ACC-03)', () => {
  const lines = (element: MascotElement): { notice: string; chatter: string } => ({
    notice: byId(element, 'mascot-bubble-notice').textContent ?? '',
    chatter: byId(element, 'mascot-bubble-chatter').textContent ?? '',
  })

  it('announces a plain line: it is the one with the live region', () => {
    const element = mounted([])
    element.say('Something went wrong')
    expect(lines(element)).toEqual({ notice: 'Something went wrong', chatter: '' })
    const notice = byId(element, 'mascot-bubble-notice')
    expect(notice.getAttribute('role')).toBe('status')
    expect(notice.getAttribute('aria-live')).toBe('polite')
    expect(byId(element, 'mascot-bubble').hasAttribute('data-decorative')).toBe(false)
  })

  it('does not announce a remark of the character, and marks the bubble', () => {
    const element = mounted([])
    element.say('This one is slow.', undefined, true)
    expect(lines(element)).toEqual({ notice: '', chatter: 'This one is slow.' })
    expect(byId(element, 'mascot-bubble-chatter').getAttribute('aria-hidden')).toBe('true')
    expect(byId(element, 'mascot-bubble-chatter').hasAttribute('role')).toBe(false)
    expect(byId(element, 'mascot-bubble').hasAttribute('data-decorative')).toBe(true)
  })

  it('shows one line at a time: the next one takes the place of the last, whichever kind it is', () => {
    const element = mounted([])
    element.say('Hello', undefined, false)
    element.say('Hey, that tickles.', undefined, true)
    expect(lines(element)).toEqual({ notice: '', chatter: 'Hey, that tickles.' })
    element.say('Check once more before you confirm')
    expect(lines(element)).toEqual({ notice: 'Check once more before you confirm', chatter: '' })
    expect(byId(element, 'mascot-bubble').hasAttribute('data-decorative')).toBe(false)
  })

  it('sets a remark as text, never as markup', () => {
    const element = mounted([])
    element.say('<img src=x onerror="window.__pwned=1">', undefined, true)
    expect(lines(element).chatter).toBe('<img src=x onerror="window.__pwned=1">')
    expect(element.shadowRoot?.querySelector('img')).toBeNull()
  })
})

describe('dragging the character to a corner', () => {
  const SIZE = 72
  const AT: Record<Corner, [number, number]> = {
    'top-left': [16, 16],
    'top-right': [912, 16],
    'bottom-left': [16, 712],
    'bottom-right': [912, 712],
  }

  /** A window of 1000 by 800 and a character that stands where its corner puts it. */
  function stage(element: MascotElement): void {
    vi.spyOn(element, 'getBoundingClientRect').mockImplementation(() => {
      const [left, top] = AT[element.getAttribute('data-corner') as Corner]
      return { left, top, right: left + SIZE, bottom: top + SIZE, width: SIZE, height: SIZE, x: left, y: top, toJSON: () => ({}) }
    })
  }

  function draggable(): { element: MascotElement; moved: Corner[]; trigger: HTMLElement; root: HTMLElement } {
    const element = mounted([])
    stage(element)
    element.setDraggable(true)
    const moved: Corner[] = []
    element.onMove = (corner) => moved.push(corner)
    return { element, moved, trigger: byId(element, 'mascot-menu-button'), root: element.shadowRoot?.querySelector('.root') as HTMLElement }
  }

  function pointer(target: HTMLElement, type: string, x: number, y: number, init: PointerEventInit = {}): void {
    target.dispatchEvent(
      new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0, bubbles: true, cancelable: true, composed: true, ...init }),
    )
  }

  /** From the middle of the character in the bottom right corner to a point. */
  function drag(trigger: HTMLElement, x: number, y: number, finish: 'pointerup' | 'pointercancel' = 'pointerup'): void {
    pointer(trigger, 'pointerdown', 948, 748)
    pointer(trigger, 'pointermove', x, y)
    pointer(trigger, finish, x, y)
  }

  beforeEach(() => {
    Object.defineProperty(document.documentElement, 'clientWidth', { value: 1000, configurable: true })
    Object.defineProperty(document.documentElement, 'clientHeight', { value: 800, configurable: true })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    Reflect.deleteProperty(document.documentElement, 'clientWidth')
    Reflect.deleteProperty(document.documentElement, 'clientHeight')
  })

  it('is off until the runtime allows it: a press that moves is nothing', () => {
    const element = mounted([])
    stage(element)
    const moved: Corner[] = []
    element.onMove = (corner) => moved.push(corner)

    drag(byId(element, 'mascot-menu-button'), 100, 100)

    expect(element.hasAttribute('data-draggable')).toBe(false)
    expect(element.hasAttribute('data-dragging')).toBe(false)
    expect(moved).toEqual([])
    expect(element.getAttribute('data-corner')).toBe('bottom-right')
  })

  it('moves with the pointer, closes the menu, and drops into the nearest corner', () => {
    const { element, moved, trigger, root } = draggable()
    openMenu(element)
    expect(menuOf(element).hidden).toBe(false)

    pointer(trigger, 'pointerdown', 948, 748)
    pointer(trigger, 'pointermove', 500, 400)
    expect(element.hasAttribute('data-dragging')).toBe(true)
    expect(menuOf(element).hidden).toBe(true)
    expect(root.style.transform).toBe('translate(-448px, -348px)')

    pointer(trigger, 'pointermove', 100, 100)
    pointer(trigger, 'pointerup', 100, 100)

    expect(element.hasAttribute('data-dragging')).toBe(false)
    expect(element.getAttribute('data-corner')).toBe('top-left')
    expect(moved).toEqual(['top-left'])
  })

  it.each<[string, number, number, Corner]>([
    ['the top right', 900, 100, 'top-right'],
    ['the bottom left', 100, 700, 'bottom-left'],
    ['the top left', 100, 100, 'top-left'],
  ])('picks the corner by where the character was let go: %s', (_name, x, y, corner) => {
    const { element, moved, trigger } = draggable()
    drag(trigger, x, y)

    expect(element.getAttribute('data-corner')).toBe(corner)
    expect(moved).toEqual([corner])
  })

  it('keeps the character inside the window however far the pointer goes', () => {
    const { trigger, root } = draggable()
    pointer(trigger, 'pointerdown', 948, 748)
    pointer(trigger, 'pointermove', -5000, -5000)
    expect(root.style.transform).toBe('translate(-912px, -712px)')

    pointer(trigger, 'pointermove', 9000, 9000)
    expect(root.style.transform).toBe('translate(16px, 16px)')
  })

  it('goes back into the same corner without a report when it is let go in the same quarter', () => {
    const { element, moved, trigger } = draggable()
    drag(trigger, 900, 700)

    expect(element.getAttribute('data-corner')).toBe('bottom-right')
    expect(moved).toEqual([])
  })

  it('treats a short move as a click: the menu opens and nothing is dragged', () => {
    const { element, moved, trigger } = draggable()
    pointer(trigger, 'pointerdown', 948, 748)
    pointer(trigger, 'pointermove', 951, 750)
    expect(element.hasAttribute('data-dragging')).toBe(false)
    pointer(trigger, 'pointerup', 951, 750)
    trigger.click()

    expect(moved).toEqual([])
    expect(menuOf(element).hidden).toBe(false)
  })

  it('does not open the menu on the click that ends a drag, and only on that one', () => {
    const { element, trigger } = draggable()
    drag(trigger, 100, 100)

    trigger.click()
    expect(menuOf(element).hidden).toBe(true)
    trigger.click()
    expect(menuOf(element).hidden).toBe(false)
  })

  it('forgets the swallowed click when none follows the drop', () => {
    vi.useFakeTimers()
    const { element, trigger } = draggable()
    drag(trigger, 100, 100)
    vi.advanceTimersByTime(1)

    trigger.click()
    expect(menuOf(element).hidden).toBe(false)
  })

  it('gives the way back to where it stood when the pointer is cancelled', () => {
    const { element, moved, trigger, root } = draggable()
    drag(trigger, 100, 100, 'pointercancel')

    expect(element.hasAttribute('data-dragging')).toBe(false)
    expect(element.getAttribute('data-corner')).toBe('bottom-right')
    expect(moved).toEqual([])
    expect(root.style.transform).toBe('')
  })

  it('answers only the pointer that pressed, the main button and the primary pointer', () => {
    const { element, moved, trigger } = draggable()

    pointer(trigger, 'pointerdown', 948, 748, { button: 2 })
    pointer(trigger, 'pointermove', 100, 100)
    expect(element.hasAttribute('data-dragging')).toBe(false)

    pointer(trigger, 'pointerdown', 948, 748, { isPrimary: false, pointerId: 2 })
    pointer(trigger, 'pointermove', 100, 100, { pointerId: 2, isPrimary: false })
    expect(element.hasAttribute('data-dragging')).toBe(false)

    pointer(trigger, 'pointerdown', 948, 748)
    pointer(trigger, 'pointermove', 100, 100, { pointerId: 7 })
    expect(element.hasAttribute('data-dragging')).toBe(false)
    pointer(trigger, 'pointerup', 100, 100, { pointerId: 7 })
    expect(moved).toEqual([])
  })

  it('stops a drag in progress when the person may no longer move the character', () => {
    const { element, moved, trigger, root } = draggable()
    pointer(trigger, 'pointerdown', 948, 748)
    pointer(trigger, 'pointermove', 100, 100)
    expect(element.hasAttribute('data-dragging')).toBe(true)

    element.setDraggable(false)

    expect(element.hasAttribute('data-dragging')).toBe(false)
    expect(element.hasAttribute('data-draggable')).toBe(false)
    expect(element.getAttribute('data-corner')).toBe('bottom-right')
    expect(moved).toEqual([])
    expect(root.style.transform).toBe('')
  })

  it('glides from where it was let go to its corner, and stops marking the glide when it is over', () => {
    vi.useFakeTimers()
    const { element, trigger, root } = draggable()
    drag(trigger, 100, 100)
    expect(element.getAttribute('data-corner')).toBe('top-left')

    expect(root.hasAttribute('data-settling')).toBe(true)
    vi.advanceTimersByTime(300)
    expect(root.hasAttribute('data-settling')).toBe(false)
    expect(root.style.transform).toBe('')
  })

  it('does not glide when the person asks for less motion', () => {
    const { element, trigger, root } = draggable()
    element.render('idle', { disguise: false, dark: false, reduced: true, paused: false, life: false, concern: false })
    drag(trigger, 100, 100)

    expect(element.getAttribute('data-corner')).toBe('top-left')
    expect(root.hasAttribute('data-settling')).toBe(false)
    expect(root.style.transform).toBe('')
  })

  it('refuses the browser\'s own drag of a link under the character, for as long as the press lasts', () => {
    const { element, moved, trigger } = draggable()
    const nativeDrag = (): boolean => !document.dispatchEvent(new Event('dragstart', { bubbles: true, cancelable: true }))

    expect(nativeDrag()).toBe(false)
    pointer(trigger, 'pointerdown', 948, 748)
    expect(nativeDrag()).toBe(true)
    pointer(trigger, 'pointermove', 100, 100)
    expect(nativeDrag()).toBe(true)
    pointer(trigger, 'pointerup', 100, 100)

    expect(nativeDrag()).toBe(false)
    expect(moved).toEqual(['top-left'])
    expect(element.getAttribute('data-corner')).toBe('top-left')
  })

  it('lets go of the native drag when the element is taken away in the middle of a press', () => {
    const { element, trigger } = draggable()
    pointer(trigger, 'pointerdown', 948, 748)
    element.destroy()

    expect(!document.dispatchEvent(new Event('dragstart', { bubbles: true, cancelable: true }))).toBe(false)
  })

  it('does not start a second drag while the first press is still down', () => {
    const { moved, trigger } = draggable()
    pointer(trigger, 'pointerdown', 948, 748)
    pointer(trigger, 'pointerdown', 20, 20, { pointerId: 3 })
    pointer(trigger, 'pointermove', 100, 100)
    pointer(trigger, 'pointerup', 100, 100)

    expect(moved).toEqual(['top-left'])
  })
})
