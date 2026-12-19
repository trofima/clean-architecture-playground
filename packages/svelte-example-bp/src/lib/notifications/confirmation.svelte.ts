export interface Question {
  message: string
  type: 'danger' | 'warning'
}

// The question waiting for the user's answer, which the confirmation dialog shows while there is one
export class Confirmation {
  pending = $state.raw<Question>()
  #answer?: (confirmed: boolean) => void

  ask(message: string, {type}: Pick<Question, 'type'>) {
    // One question at a time: a question left unanswered is taken as not confirmed
    this.#answer?.(false)
    return new Promise<boolean>((resolve) => {
      this.#answer = resolve
      this.pending = {message, type}
    })
  }

  answer(confirmed: boolean) {
    this.#answer?.(confirmed)
    this.#answer = undefined
    this.pending = undefined
  }
}
