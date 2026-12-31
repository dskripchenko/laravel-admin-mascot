export type PhraseId =
  | 'welcome'
  | 'long-wait'
  | 'error'
  | 'danger'
  | 'hint.search'
  | 'notification'
  | 'concern'
  | 'grumble.wait'
  | 'grumble.wait-long'
  | 'grumble.relief'
  | 'grumble.wake'
  | 'grumble.poke.1'
  | 'grumble.poke.2'
  | 'grumble.poke.3'
  | 'grumble.quiet'
  | 'season.new-year.greeting'
  | 'season.new-year.poke'
  | 'season.valentines-day.greeting'
  | 'season.valentines-day.poke'
  | 'season.defenders-day.greeting'
  | 'season.defenders-day.poke'
  | 'season.womens-day.greeting'
  | 'season.womens-day.poke'
  | 'season.programmers-day.greeting'
  | 'season.programmers-day.poke'
  | 'season.halloween.greeting'
  | 'season.halloween.poke'
  | 'menu.open'
  | 'menu.pause'
  | 'menu.quiet'
  | 'menu.dnd-hour'
  | 'menu.dnd-day'
  | 'menu.settings'
  | 'menu.hide'
  | 'menu.show'
  | 'menu.hint'
  | 'menu.search'
  | 'menu.support'
  | 'menu.ask'
  | 'menu.notes'
  | 'menu.notes-unavailable'
  | 'help.more'
  | 'help.close'
  | 'help.none'
  | 'help.support-title'
  | 'help.support-text'
  | 'help.screen'
  | 'help.language'
  | 'help.version'
  | 'help.attach'
  | 'help.plain'
  | 'help.subject'
  | 'ask.title'
  | 'ask.label'
  | 'ask.placeholder'
  | 'ask.send'
  | 'ask.sending'
  | 'ask.privacy'
  | 'ask.note'
  | 'ask.sources'
  | 'ask.none'
  | 'ask.unavailable'
  | 'ask.limit'
  | 'lens.line'
  | 'lens.short'
  | 'lens.db'
  | 'lens.db-count'
  | 'lens.http'
  | 'lens.seconds'
  | 'lens.millis'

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
  notification: 'New notification',
  concern: 'There is a warning in the top bar',
  'grumble.wait': ['The server is thinking. So am I.', 'This one is slow.', 'I will wait with you.', 'Waiting is not my best skill.'],
  'grumble.wait-long': ['This is a long one.', 'Still here. Not going anywhere.', 'I would make tea, but I am a ball.'],
  'grumble.relief': ['There it is.', 'Worth the wait. Probably.', 'Done. I can breathe again.'],
  'grumble.wake': ['Five more minutes...', 'I was not asleep. Resting my eyes.', 'Oh, you are back.', 'Morning. Or whatever time it is.'],
  'grumble.poke.1': ['Hey, that tickles.', 'Yes? I am here.'],
  'grumble.poke.2': ['Okay, okay, I am awake.', 'I felt that.'],
  'grumble.poke.3': ['There is a menu for that.', 'Try the menu. It is nicer.'],
  'grumble.quiet': ['Quiet mode. Not a word.', 'Understood. Silence.'],
  'season.new-year.greeting': ['Happy New Year.', 'New year, same ball. Happy holidays.'],
  'season.new-year.poke': ['Careful, the pompom.', 'Happy holidays to you too.'],
  'season.valentines-day.greeting': ['Happy Valentine’s Day.', 'Be kind to someone today.'],
  'season.valentines-day.poke': ['Aw, thank you.', 'I am blushing. Honest.'],
  'season.defenders-day.greeting': ['Happy Defender of the Fatherland Day.', 'Congratulations on February 23.'],
  'season.defenders-day.poke': ['Cap on. Reporting for duty.', 'At ease. It is only a click.'],
  'season.womens-day.greeting': ['Happy International Women’s Day.', 'Congratulations on March 8.'],
  'season.womens-day.poke': ['Mimosa for you.', 'Spring is coming. Almost.'],
  'season.programmers-day.greeting': ['Happy Programmer’s Day.', 'It is day 256. Happy Programmer’s Day.'],
  'season.programmers-day.poke': ['A click is not a commit.', 'No bugs today. Probably.'],
  'season.halloween.greeting': ['Happy Halloween.', 'Boo. Just kidding, happy Halloween.'],
  'season.halloween.poke': ['Boo. Did I scare you?', 'The bat is shy. Do not poke it.'],
  'menu.open': 'Mascot menu',
  'menu.pause': 'Pause animation',
  'menu.quiet': 'Quiet mode',
  'menu.dnd-hour': 'Do not disturb for an hour',
  'menu.dnd-day': 'Do not disturb until the end of the day',
  'menu.settings': 'Settings',
  'menu.hide': 'Hide',
  'menu.show': 'Show the mascot',
  'menu.hint': 'Hint for this screen',
  'menu.search': 'Search',
  'menu.support': 'Contact support',
  'menu.ask': 'Ask a question',
  'menu.notes': 'Notes',
  'menu.notes-unavailable': 'Notes are not available right now',
  'help.more': 'More',
  'help.close': 'Close',
  'help.none': 'There is no hint for this screen',
  'help.support-title': 'Contact support',
  'help.support-text': 'These details can go with your message:',
  'help.screen': 'Screen',
  'help.language': 'Language',
  'help.version': 'Panel version',
  'help.attach': 'Attach and continue',
  'help.plain': 'Without details',
  'help.subject': 'Question about the admin panel',
  'ask.title': 'Ask a question',
  'ask.label': 'Your question',
  'ask.placeholder': 'For example: how do I add a client?',
  'ask.send': 'Send',
  'ask.sending': 'Looking for an answer...',
  'ask.privacy': 'Your question and excerpts of the documentation go to the language model of this panel. Do not type personal data.',
  'ask.note': 'A model wrote this answer. Check it against the source.',
  'ask.sources': 'Sources',
  'ask.none': 'The documentation has no answer to this.',
  'ask.unavailable': 'Cannot answer right now.',
  'ask.limit': 'Too many questions, try again later.',
  'lens.line': 'It took :total. The server answered in :server: :parts',
  'lens.short': 'It took :total, the server answered in :server',
  'lens.db': 'database :time',
  'lens.db-count': 'database :time, queries: :count',
  'lens.http': 'outgoing calls :time',
  'lens.seconds': ':n s',
  'lens.millis': ':n ms',
}

/**
 * Reads `{locale: {id: text or list of variants}}` as the server or a pack sends it. What is not a text, or is
 * empty, is left out, so that a phrase always has something to say.
 */
export function parseBooks(raw: unknown): Record<string, PhraseBook> {
  const books: Record<string, PhraseBook> = {}
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return books
  for (const [locale, book] of Object.entries(raw)) {
    const source = typeof book === 'object' && book !== null && !Array.isArray(book) ? book : {}
    const entries = Object.entries(source).flatMap(([id, text]): Array<[string, PhraseText]> => {
      if (typeof text === 'string') return text === '' ? [] : [[id, text]]
      if (!Array.isArray(text)) return []
      const texts = text.filter((variant): variant is string => typeof variant === 'string' && variant !== '')
      return texts.length === 0 ? [] : [[id, texts]]
    })
    books[locale] = Object.fromEntries(entries) as PhraseBook
  }
  return books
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
  /** What the pack in use says in its own voice: in each language it has, it comes before the package's own (I18-04). */
  #pack: Record<string, PhraseBook> = {}

  constructor(
    private books: Record<string, PhraseBook>,
    private readonly locale: () => string,
    private readonly random: () => number = Math.random,
  ) {}

  /** A newer set of books (the panel read the config again); what was said last is kept. */
  setBooks(books: Record<string, PhraseBook>): void {
    this.books = books
  }

  /** The phrases of the pack now shown; an empty set when the pack has none. */
  setPack(books: Record<string, PhraseBook>): void {
    this.#pack = books
  }

  /**
   * Whether the book of the panel's own language has this phrase: the English
   * one that stands in for a missing translation does not count. The remarks of
   * the character show only in a language that has them (CHR-09).
   */
  native(id: PhraseId): boolean {
    const locale = this.locale()
    const language = locale.split(/[-_]/)[0] ?? locale
    return [locale, language].some((key) => this.#pack[key]?.[id] !== undefined || this.books[key]?.[id] !== undefined)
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
    const say = (key: string): PhraseText | undefined => this.#pack[key]?.[id] ?? this.books[key]?.[id]
    return say(locale) ?? say(language) ?? say('en') ?? BUILT_IN[id]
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
