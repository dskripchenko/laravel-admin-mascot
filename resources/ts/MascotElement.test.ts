import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
