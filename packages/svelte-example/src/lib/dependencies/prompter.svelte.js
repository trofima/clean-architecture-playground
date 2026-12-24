// Implements the core Prompter: core decides when to ask the user and what, this decides how it looks.
// A confirmation is the question waiting for an answer, which the confirmation dialog shows while there is one, and answers.
export class AppPrompter {
  get confirmation() {
    return this.#confirmation
  }

  confirm(message, {type}) {
    // Core asks one thing at a time: a question left unanswered is taken as not confirmed
    this.#answer?.(false)
    const {promise, resolve} = Promise.withResolvers()
    this.#answer = resolve
    this.#confirmation = {message, type}
    return promise
  }

  answer(confirmed) {
    this.#answer?.(confirmed)
    this.#answer = undefined
    this.#confirmation = undefined
  }

  #answer
  #confirmation = $state.raw()
}
