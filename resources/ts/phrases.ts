export type PhraseId =
  | 'welcome'
  | 'long-wait'
  | 'error'
  | 'danger'
  | 'hint.search'
  | 'menu.open'
  | 'menu.pause'
  | 'menu.quiet'
  | 'menu.dnd-hour'
  | 'menu.dnd-day'
  | 'menu.settings'
  | 'menu.hide'
  | 'menu.show'

export type PhraseBook = Partial<Record<PhraseId, string>>

/** The last resort: English, so a missing translation never leaves the mascot mute. */
const BUILT_IN: Record<PhraseId, string> = {
  welcome: 'Hello, :name',
  'long-wait': 'Still working on it',
  error: 'Something went wrong',
  danger: 'Check once more before you confirm',
  'hint.search': 'Press :key to search. Click me for the menu',
  'menu.open': 'Mascot menu',
  'menu.pause': 'Pause animation',
  'menu.quiet': 'Quiet mode',
  'menu.dnd-hour': 'Do not disturb for an hour',
  'menu.dnd-day': 'Do not disturb until the end of the day',
  'menu.settings': 'Settings',
  'menu.hide': 'Hide',
  'menu.show': 'Show the mascot',
}

/**
 * The mascot's own phrases. The server sends them for every language it has
 * (`phrases[locale]`), the browser picks by the panel's current language, so a
 * switch of language needs no reload.
 */
export class Phrases {
  constructor(
    private readonly books: Record<string, PhraseBook>,
    private readonly locale: () => string,
  ) {}

  get(id: PhraseId, params: Record<string, string> = {}): string {
    const locale = this.locale()
    const language = locale.split(/[-_]/)[0] ?? locale
    const text = this.books[locale]?.[id] ?? this.books[language]?.[id] ?? this.books['en']?.[id] ?? BUILT_IN[id]
    return text.replace(/:([a-z]+)/g, (whole, key: string) => params[key] ?? whole)
  }
}
