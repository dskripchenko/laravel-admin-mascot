/**
 * The notes (ADR-010): the card with the list and the form, and the reminders. This is a file of its own, fetched by the
 * runtime when a person chooses "Notes" or has a reminder waiting, so that nobody pays for it who does not use it.
 *
 * It imports nothing from the runtime but types: the two share no chunk, and everything the module may use of the
 * runtime is in the kit it is given (notesKit.ts).
 */
import type { NotesHandle, NotesKit } from '../notesKit'
import { createCard } from './card'
import { css } from './css'
import { createShared } from './shared'
import { createReminders } from './reminders'

export function start(kit: NotesKit): NotesHandle {
  const shared = createShared(kit)
  kit.styles(css)
  // The two refer to each other: the card tells the reminders, and a reminder opens the card.
  const reminders = createReminders(shared, (id) => card.open(id))
  const card = createCard(shared, (notes) => reminders.replace(notes))
  return {
    open: (id) => card.open(id),
    stop() {
      reminders.stop()
      card.stop()
    },
  }
}
