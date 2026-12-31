import { describe, expect, it, vi } from 'vitest'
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

  it('speaks the labels of the help in the language of the panel, and in English where a book has none', () => {
    const phrases = new Phrases({ de: { 'help.close': 'Schließen', 'menu.hint': 'Hinweis zu diesem Bildschirm' } }, () => 'de')
    expect(phrases.get('help.close')).toBe('Schließen')
    expect(phrases.get('menu.hint')).toBe('Hinweis zu diesem Bildschirm')
    expect(phrases.get('help.attach')).toBe('Attach and continue')
    expect(phrases.get('help.support-text')).toBe('These details can go with your message:')
  })

  it('does not take the labels of the help for a remark of the character', () => {
    const phrases = new Phrases({ de: { 'help.close': 'Schließen' } }, () => 'de')
    expect(phrases.native('grumble.wait')).toBe(false)
    expect(phrases.native('help.close')).toBe(true)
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

describe('the phrases of a pack', () => {
  it('say what the pack says in the language that both have, before the package does', () => {
    const phrases = new Phrases({ en: { welcome: 'Hello' }, ru: { welcome: 'Привет' } }, () => 'ru')
    phrases.setPack({ ru: { welcome: 'Здорово' }, en: { welcome: 'Ahoy' } })
    expect(phrases.get('welcome')).toBe('Здорово')
  })

  it('do not take the place of the package in a language the pack has no words in', () => {
    const phrases = new Phrases({ en: { welcome: 'Hello' }, ru: { welcome: 'Привет' } }, () => 'ru')
    phrases.setPack({ en: { welcome: 'Ahoy' } })
    expect(phrases.get('welcome')).toBe('Привет')
  })

  it('stand in for English too, and for the built-in text, in a language neither has', () => {
    const phrases = new Phrases({ en: { welcome: 'Hello' } }, () => 'zh')
    phrases.setPack({ en: { welcome: 'Ahoy' } })
    expect(phrases.get('welcome')).toBe('Ahoy')
    expect(phrases.get('error')).toBe('Something went wrong')
  })

  it('follow the language of the region, and keep the variants', () => {
    const phrases = new Phrases({}, () => 'de-AT', () => 0)
    phrases.setPack({ de: { welcome: ['Servus', 'Hallo'] } })
    expect(phrases.get('welcome')).toBe('Servus')
  })

  it('count as the remarks of the language, so that the character may grumble in it', () => {
    const phrases = new Phrases({ en: {} }, () => 'de')
    expect(phrases.native('grumble.wait')).toBe(false)
    phrases.setPack({ de: { 'grumble.wait': 'Hm.' } })
    expect(phrases.native('grumble.wait')).toBe(true)
  })

  it('go away with the pack, and a newer set of the package\'s books leaves them be', () => {
    const phrases = new Phrases({ en: { welcome: 'Hello' } }, () => 'en')
    phrases.setPack({ en: { welcome: 'Ahoy' } })
    phrases.setBooks({ en: { welcome: 'Hello again' } })
    expect(phrases.get('welcome')).toBe('Ahoy')
    phrases.setPack({})
    expect(phrases.get('welcome')).toBe('Hello again')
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

describe('the phrases with variants', () => {
  /** A fixed row of numbers in 0..1, so that a test says which variant comes. */
  const row = (...values: number[]): (() => number) => {
    let i = 0
    return () => values[i++ % values.length] ?? 0
  }
  const book = { en: { welcome: ['one', 'two', 'three'] } }

  it('takes the variant the random number points at', () => {
    expect(new Phrases(book, () => 'en', row(0)).get('welcome')).toBe('one')
    expect(new Phrases(book, () => 'en', row(0.4)).get('welcome')).toBe('two')
    expect(new Phrases(book, () => 'en', row(0.999)).get('welcome')).toBe('three')
  })

  it('never says the same variant twice in a row, whatever the numbers are', () => {
    for (const numbers of [[0], [0.999], [0.5], [0, 0.999], [0.2, 0.7, 0.4]]) {
      const phrases = new Phrases(book, () => 'en', row(...numbers))
      let previous = ''
      for (let i = 0; i < 30; i++) {
        const said = phrases.get('welcome')
        expect(said).not.toBe(previous)
        previous = said
      }
    }
  })

  it('reaches every variant', () => {
    let seed = 7
    const phrases = new Phrases(book, () => 'en', () => ((seed = (seed * 48271) % 2147483647) / 2147483647))
    const said = new Set(Array.from({ length: 60 }, () => phrases.get('welcome')))
    expect(said).toEqual(new Set(['one', 'two', 'three']))
  })

  it('keeps what was said last for each phrase on its own', () => {
    const phrases = new Phrases({ en: { welcome: ['a', 'b'], 'long-wait': ['c', 'd'] } }, () => 'en', row(0))
    expect([phrases.get('welcome'), phrases.get('long-wait'), phrases.get('welcome')]).toEqual(['a', 'c', 'b'])
  })

  it('always gives the first variant when asked not to vary, and does not count it as said', () => {
    const phrases = new Phrases(book, () => 'en', row(0.999))
    expect(phrases.get('welcome', {}, false)).toBe('one')
    expect(phrases.get('welcome', {}, false)).toBe('one')
    expect(phrases.get('welcome')).toBe('three')
  })

  it('says a phrase with one text as it is, with no draw', () => {
    const random = vi.fn(() => 0.5)
    const phrases = new Phrases({ en: { error: 'Oops' } }, () => 'en', random)
    expect(phrases.get('error')).toBe('Oops')
    expect(random).not.toHaveBeenCalled()
  })

  it('fills the placeholders of a variant', () => {
    const phrases = new Phrases({ en: { welcome: ['Hi, :name'] } }, () => 'en')
    expect(phrases.get('welcome', { name: 'Ada' })).toBe('Hi, Ada')
  })

  it('has built-in variants for the welcome, the long wait and every remark of the character', () => {
    const phrases = new Phrases({}, () => 'en', row(0, 0.5, 0.999))
    const ids = ['welcome', 'long-wait', 'grumble.wait', 'grumble.wait-long', 'grumble.relief', 'grumble.wake', 'grumble.poke.1', 'grumble.poke.2', 'grumble.poke.3', 'grumble.quiet'] as const
    for (const id of ids) {
      const said = new Set(Array.from({ length: 12 }, () => phrases.get(id)))
      expect(said.size, id).toBeGreaterThan(1)
      for (const text of said) expect(text.length, id).toBeGreaterThan(0)
    }
  })

  it('takes a book that arrives later (the panel read its config again)', () => {
    const phrases = new Phrases({ en: { error: 'Oops' } }, () => 'en')
    phrases.setBooks({ en: { error: 'Uh-oh' } })
    expect(phrases.get('error')).toBe('Uh-oh')
  })
})

describe('Phrases.native: the remarks exist in the language of the panel', () => {
  const books = { en: { 'grumble.wait': ['x'] }, ru: { 'grumble.wait': ['у'] } }

  it('is true for a language that has the phrase, with or without the region', () => {
    expect(new Phrases(books, () => 'ru').native('grumble.wait')).toBe(true)
    expect(new Phrases(books, () => 'ru-RU').native('grumble.wait')).toBe(true)
    expect(new Phrases(books, () => 'en_GB').native('grumble.wait')).toBe(true)
  })

  it('is false for a language that has none, even though English and the built-in text stand in for it', () => {
    const phrases = new Phrases(books, () => 'de')
    expect(phrases.native('grumble.wait')).toBe(false)
    expect(phrases.get('grumble.wait')).not.toBe('')
  })

  it('follows a change of language', () => {
    let locale = 'de'
    const phrases = new Phrases(books, () => locale)
    expect(phrases.native('grumble.wait')).toBe(false)
    locale = 'ru'
    expect(phrases.native('grumble.wait')).toBe(true)
  })

  it('looks at the phrase asked for, not at the book as a whole', () => {
    expect(new Phrases({ de: { welcome: ['Hallo'] } }, () => 'de').native('grumble.wait')).toBe(false)
  })
})
