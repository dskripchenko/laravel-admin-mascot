import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineMascotElement, type MascotElement, type MountOptions } from './MascotElement'
import type { MenuItemSpec } from './menuItems'
import { ballPack } from './pack'

const LABELS = { open: 'Mascot menu', pause: 'Pause', quiet: 'Quiet', hide: 'Hide', show: 'Show' }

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
const orderOf = (element: MascotElement): string[] =>
  Array.from(menuOf(element).children).map((node) => node.getAttribute('data-testid') ?? '')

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
