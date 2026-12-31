/**
 * The part of the card that takes a question and shows the answer (ADR-008). It builds the nodes and knows nothing of
 * the network: the element puts them into its card and the runtime sends the question.
 *
 * What the person types stays in the field until it is sent. It is not copied to an attribute, an event or the storage
 * (SAF-11), and every text that comes from outside is set as text.
 */
import { QUESTION_MAX, QUESTION_MIN } from './ask'

export interface AskSpec {
  label: string
  placeholder: string
  send: string
  privacy: string
  /** Called with the question the person sent, trimmed; never while an answer is awaited. */
  onSend: (question: string) => void
}

export type AskAction = 'search' | 'support'

export type AskView =
  | { kind: 'busy'; text: string }
  | {
      kind: 'answer'
      text: string
      note: string
      sourcesLabel: string
      sources: ReadonlyArray<{ title: string; href: string | null; external: boolean }>
    }
  | { kind: 'failure'; text: string; actions: ReadonlyArray<{ id: AskAction; label: string }> }

/** What the element lends the form: its own way of making a link of the card, of guarding a handler, and of taking an action. */
export interface AskHooks {
  link(href: string, label: string, testId: string, external: boolean): HTMLAnchorElement
  safe<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => void
  action(id: AskAction): void
}

export interface AskForm {
  /** The label, the field, the note on the privacy and the place of the answer, in the order of the card. */
  nodes: HTMLElement[]
  /** The button that sends; the element puts it among the actions of the card. */
  send: HTMLButtonElement
  focus(): void
  show(view: AskView): void
}

function paragraph(text: string, testId: string, className = 'card-text'): HTMLElement {
  const node = document.createElement('p')
  node.className = className
  node.setAttribute('data-testid', testId)
  node.textContent = text
  return node
}

export function buildAsk(spec: AskSpec, hooks: AskHooks): AskForm {
  const label = document.createElement('label')
  label.className = 'card-ask-label'
  label.htmlFor = 'mascot-ask-input'
  label.textContent = spec.label

  const input = document.createElement('textarea')
  input.id = 'mascot-ask-input'
  input.className = 'card-ask-input'
  input.rows = 3
  input.maxLength = QUESTION_MAX
  input.placeholder = spec.placeholder
  input.setAttribute('data-testid', 'mascot-ask-input')
  input.setAttribute('aria-describedby', 'mascot-ask-privacy')

  const privacy = paragraph(spec.privacy, 'mascot-ask-privacy', 'card-text card-ask-privacy')
  privacy.id = 'mascot-ask-privacy'

  const answer = document.createElement('div')
  answer.className = 'card-ask-answer'
  answer.setAttribute('data-testid', 'mascot-ask-answer')
  answer.setAttribute('aria-live', 'polite')
  answer.setAttribute('aria-busy', 'false')

  const send = document.createElement('button')
  send.type = 'button'
  send.className = 'card-ask-send'
  send.setAttribute('data-testid', 'mascot-ask-send')
  send.textContent = spec.send
  send.disabled = true

  let busy = false
  const sync = (): void => {
    send.disabled = busy || input.value.trim().length < QUESTION_MIN
  }
  const submit = (): void => {
    const question = input.value.trim()
    if (busy || question.length < QUESTION_MIN) return
    spec.onSend(question)
  }

  input.addEventListener('input', hooks.safe(sync))
  input.addEventListener(
    'keydown',
    hooks.safe((event: KeyboardEvent) => {
      // Enter sends, Shift+Enter breaks the line; a key that confirms a composition (an input method) is not a send.
      if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return
      event.preventDefault()
      submit()
    }),
  )
  send.addEventListener('click', hooks.safe(submit))

  const show = (view: AskView): void => {
    busy = view.kind === 'busy'
    answer.setAttribute('aria-busy', String(busy))
    answer.replaceChildren()
    sync()

    answer.append(paragraph(view.text, 'mascot-ask-text', 'card-text card-ask-text'))
    if (view.kind === 'answer') {
      answer.append(paragraph(view.note, 'mascot-ask-note', 'card-text card-ask-note'))
      if (view.sources.length > 0) {
        answer.append(paragraph(view.sourcesLabel, 'mascot-ask-sources-label', 'card-text card-ask-sources-label'))
        const list = document.createElement('ul')
        list.className = 'card-ask-sources'
        for (const source of view.sources) {
          const item = document.createElement('li')
          item.setAttribute('data-testid', 'mascot-ask-source')
          if (source.href === null) item.textContent = source.title
          else item.append(hooks.link(source.href, source.title, 'mascot-ask-source-link', source.external))
          list.append(item)
        }
        answer.append(list)
      }
    }
    if (view.kind === 'failure' && view.actions.length > 0) {
      const actions = document.createElement('div')
      actions.className = 'card-actions'
      for (const action of view.actions) {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'card-ask-action'
        button.setAttribute('data-testid', `mascot-ask-${action.id}`)
        button.textContent = action.label
        button.addEventListener('click', hooks.safe(() => hooks.action(action.id)))
        actions.append(button)
      }
      answer.append(actions)
    }
  }

  return { nodes: [label, input, privacy, answer], send, focus: () => input.focus(), show }
}
