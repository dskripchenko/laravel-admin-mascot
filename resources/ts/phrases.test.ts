import { describe, expect, it } from 'vitest'
import { Phrases } from './phrases'

describe('Phrases', () => {
  it('picks the book of the current locale', () => {
    const phrases = new Phrases({ en: { welcome: 'Hello' }, ru: { welcome: 'Привет' } }, () => 'ru')
    expect(phrases.get('welcome')).toBe('Привет')
  })

  it('follows a change of locale without being rebuilt', () => {
    let locale = 'en'
    const phrases = new Phrases({ en: { error: 'Oops' }, ru: { error: 'Ой' } }, () => locale)
    expect(phrases.get('error')).toBe('Oops')
    locale = 'ru'
    expect(phrases.get('error')).toBe('Ой')
  })

  it('uses the language when the region has no book of its own', () => {
    const phrases = new Phrases({ de: { welcome: 'Hallo' } }, () => 'de-AT')
    expect(phrases.get('welcome')).toBe('Hallo')
  })

  it('falls back to English, then to the built-in text', () => {
    const phrases = new Phrases({ en: { welcome: 'Hello' } }, () => 'zh')
    expect(phrases.get('welcome')).toBe('Hello')
    expect(phrases.get('danger')).toBe('Check once more before you confirm')
  })

  it('fills :name and leaves unknown placeholders alone', () => {
    const phrases = new Phrases({ en: { welcome: 'Hi :name, see :other' } }, () => 'en')
    expect(phrases.get('welcome', { name: 'Ada' })).toBe('Hi Ada, see :other')
  })

  it('never reads a value as markup', () => {
    const phrases = new Phrases({ en: { welcome: ':name' } }, () => 'en')
    expect(phrases.get('welcome', { name: '<img src=x onerror=alert(1)>' })).toBe('<img src=x onerror=alert(1)>')
  })
})

describe('the hint and the new menu items', () => {
  it('fills the key of the shortcut into the hint', () => {
    const phrases = new Phrases({}, () => 'en')
    expect(phrases.get('hint.search', { key: 'Ctrl+K' })).toBe('Press Ctrl+K to search. Click me for the menu')
  })

  it('has a built-in text for every new menu item', () => {
    const phrases = new Phrases({}, () => 'en')
    expect(phrases.get('menu.dnd-hour')).toBe('Do not disturb for an hour')
    expect(phrases.get('menu.dnd-day')).toBe('Do not disturb until the end of the day')
    expect(phrases.get('menu.settings')).toBe('Settings')
  })
})
