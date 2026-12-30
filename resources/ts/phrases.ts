export type PhraseId =
  | 'welcome'
  | 'long-wait'
  | 'error'
  | 'danger'
  | 'hint.search'
  | 'grumble.wait'
  | 'grumble.wait-long'
  | 'grumble.relief'
  | 'grumble.wake'
  | 'grumble.poke.1'
  | 'grumble.poke.2'
  | 'grumble.poke.3'
  | 'grumble.quiet'
  | 'menu.open'
  | 'menu.pause'
  | 'menu.quiet'
  | 'menu.dnd-hour'
  | 'menu.dnd-day'
  | 'menu.settings'
  | 'menu.hide'
  | 'menu.show'

/** A phrase is one text, or a list of variants the mascot picks from. */
export type PhraseText = string | readonly string[]

export type PhraseBook = Partial<Record<PhraseId, PhraseText>>

/** The last resort: English, so a missing translation never leaves the mascot mute. */
const BUILT_IN: Record<PhraseId, PhraseText> = {
  welcome: ['Hello, :name', 'Welcome back, :name', 'Good to see you, :name'],
  'long-wait': ['Still working on it', 'One moment more', 'Hang on, it is still running'],
  error: 'Something went wrong',
  danger: 'Check once more before you confirm',
  'hint.search': 'Press :key to search. Click me for the menu',
  'grumble.wait': ['The server is thinking. So am I.', 'This one is slow.', 'I will wait with you.', 'Waiting is not my best skill.'],
  'grumble.wait-long': ['This is a long one.', 'Still here. Not going anywhere.', 'I would make tea, but I am a ball.'],
  'grumble.relief': ['There it is.', 'Worth the wait. Probably.', 'Done. I can breathe again.'],
  'grumble.wake': ['Five more minutes...', 'I was not asleep. Resting my eyes.', 'Oh, you are back.', 'Morning. Or whatever time it is.'],
  'grumble.poke.1': ['Hey, that tickles.', 'Yes? I am here.'],
  'grumble.poke.2': ['Okay, okay, I am awake.', 'I felt that.'],
  'grumble.poke.3': ['There is a menu for that.', 'Try the menu. It is nicer.'],
  'grumble.quiet': ['Quiet mode. Not a word.', 'Understood. Silence.'],
  'menu.open': 'Mascot menu',
  'menu.pause': 'Pause animation',
  'menu.quiet': 'Quiet mode',
  'menu.dnd-hour': 'Do not disturb for an hour',
  'menu.dnd-day': 'Do not disturb until the end of the day',
  'menu.settings': 'Settings',
  'menu.hide': 'Hide',
  'menu.show': 'Show the mascot',
}

function variants(text: PhraseText): readonly string[] {
  return typeof text === 'string' ? [text] : text
}

/**
 * The mascot's own phrases. The server sends them for every language it has
 * (`phrases[locale]`), the browser picks by the panel's current language, so a
 * switch of language needs no reload.
 *
 * A phrase with variants gives a random one and never the same twice in a row.
 * The random numbers come from outside, so a test can say which comes.
 */
export class Phrases {
  readonly #last = new Map<PhraseId, number>()

  constructor(
    private books: Record<string, PhraseBook>,
    private readonly locale: () => string,
    private readonly random: () => number = Math.random,
  ) {}

  /** A newer set of books (the panel read the config again); what was said last is kept. */
  setBooks(books: Record<string, PhraseBook>): void {
    this.books = books
  }

  /**
   * Whether the book of the panel's own language has this phrase: the English
   * one that stands in for a missing translation does not count. The remarks of
   * the character show only in a language that has them (CHR-09).
   */
  native(id: PhraseId): boolean {
    const locale = this.locale()
    const language = locale.split(/[-_]/)[0] ?? locale
    return this.books[locale]?.[id] !== undefined || this.books[language]?.[id] !== undefined
  }

  /** `vary` false always gives the first variant: the plain profile speaks as the first release did. */
  get(id: PhraseId, params: Record<string, string> = {}, vary = true): string {
    const options = variants(this.#find(id))
    const index = vary ? this.#pick(id, options.length) : 0
    const text = options[index] ?? options[0] ?? ''
    return text.replace(/:([a-z]+)/g, (whole, key: string) => params[key] ?? whole)
  }

  #find(id: PhraseId): PhraseText {
    const locale = this.locale()
    const language = locale.split(/[-_]/)[0] ?? locale
    return this.books[locale]?.[id] ?? this.books[language]?.[id] ?? this.books['en']?.[id] ?? BUILT_IN[id]
  }

  #pick(id: PhraseId, count: number): number {
    if (count <= 1) return 0
    const last = this.#last.get(id)
    const skip = last !== undefined && last < count
    // Draw among the others, then step over the one said last.
    const pool = skip ? count - 1 : count
    let index = Math.min(pool - 1, Math.max(0, Math.floor(this.random() * pool)))
    if (skip && index >= last) index += 1
    this.#last.set(id, index)
    return index
  }
}
