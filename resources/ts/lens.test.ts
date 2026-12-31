import { describe, expect, it } from 'vitest'
import { lensLine, readTiming } from './lens'
import { Phrases, type PhraseBook } from './phrases'

const phrases = (locale = 'en', books: Record<string, PhraseBook> = {}): Phrases => new Phrases(books, () => locale)

describe('readTiming', () => {
  it('reads the four numbers', () => {
    expect(readTiming({ total: 3900, db: 2700, dbCount: 41, http: 600 })).toEqual({ total: 3900, db: 2700, dbCount: 41, http: 600 })
  })

  it('wants the total, and nothing without it', () => {
    for (const raw of [undefined, null, 'x', 7, [], {}, { db: 5 }, { total: '3900' }, { total: -1 }, { total: Number.NaN }, { total: Infinity }]) {
      expect(readTiming(raw)).toBeNull()
    }
  })

  it('leaves out a part that is not a number, and a count that is not a whole number', () => {
    expect(readTiming({ total: 5, db: 'x', dbCount: 3, http: -2 })).toEqual({ total: 5 })
    expect(readTiming({ total: 5, db: 2, dbCount: 1.5 })).toEqual({ total: 5, db: 2 })
    expect(readTiming({ total: 5, db: 2, dbCount: -1 })).toEqual({ total: 5, db: 2 })
  })

  it('takes the count only with the time of the database it belongs to', () => {
    expect(readTiming({ total: 5, dbCount: 41 })).toEqual({ total: 5 })
  })

  it('takes nothing else from the payload', () => {
    const timing = readTiming({ total: 5, db: 1, label: 'secret', url: '/api/v1/orders/42?token=abc', cache: 3 })
    expect(Object.keys(timing ?? {}).sort()).toEqual(['db', 'total'])
  })
})

describe('lensLine', () => {
  it('names the time of the person, the server and the parts', () => {
    const text = lensLine(phrases(), 'en', 4200, { total: 3900, db: 2700, dbCount: 41, http: 600 })
    expect(text).toBe('It took 4.2 s. The server answered in 3.9 s: database 2.7 s, queries: 41, outgoing calls 600 ms')
  })

  it('says only the total when the header had nothing more', () => {
    expect(lensLine(phrases(), 'en', 4200, { total: 3900 })).toBe('It took 4.2 s, the server answered in 3.9 s')
  })

  it('names the database without a count when there is none, and the outgoing calls only when they took time', () => {
    expect(lensLine(phrases(), 'en', 4200, { total: 3900, db: 2700, http: 0 })).toBe('It took 4.2 s. The server answered in 3.9 s: database 2.7 s')
    expect(lensLine(phrases(), 'en', 4200, { total: 3900, http: 1500 })).toBe('It took 4.2 s. The server answered in 3.9 s: outgoing calls 1.5 s')
  })

  it('writes less than a second in milliseconds', () => {
    expect(lensLine(phrases(), 'en', 5000, { total: 4800, db: 950 })).toBe('It took 5.0 s. The server answered in 4.8 s: database 950 ms')
  })

  it('puts the numbers in the form of the language of the panel', () => {
    const ru: Record<string, PhraseBook> = {
      ru: {
        'lens.line': 'Это заняло :total. Сервер ответил за :server: :parts',
        'lens.db-count': 'база данных :time, запросов: :count',
        'lens.http': 'исходящие вызовы :time',
        'lens.seconds': ':n с',
        'lens.millis': ':n мс',
      },
    }
    expect(lensLine(phrases('ru', ru), 'ru', 4200, { total: 3900, db: 2700, dbCount: 41, http: 600 })).toBe(
      'Это заняло 4,2 с. Сервер ответил за 3,9 с: база данных 2,7 с, запросов: 41, исходящие вызовы 600 мс',
    )
    const zh: Record<string, PhraseBook> = {
      zh: { 'lens.line': '用了 :total。服务器响应用时 :server：:parts', 'lens.db': '数据库 :time', 'lens.http': '外部调用 :time', 'lens.seconds': ':n 秒', 'lens.millis': ':n 毫秒' },
    }
    expect(lensLine(phrases('zh', zh), 'zh', 4200, { total: 3900, db: 2700, http: 600 })).toBe('用了 4.2 秒。服务器响应用时 3.9 秒：数据库 2.7 秒，外部调用 600 毫秒')
    expect(lensLine(phrases('de'), 'de-DE', 4200, { total: 3900 })).toBe('It took 4,2 s, the server answered in 3,9 s')
  })

  it('does not stumble over a language tag it does not know', () => {
    expect(lensLine(phrases(), 'not a locale!', 4200, { total: 3900 })).toBe('It took 4.2 s, the server answered in 3.9 s')
  })

  it('has no address, no name of a metric and nothing of a query in what it says', () => {
    const timing = readTiming({ total: 3900, db: 2700, dbCount: 41, http: 600, url: '/api/v1/orders/42?token=abc', app: 1, boot: 8 }) ?? { total: 0 }
    const text = lensLine(phrases(), 'en', 4200, timing)
    for (const word of ['/api', 'token', 'boot', 'app', 'http:']) expect(text).not.toContain(word)
  })
})
