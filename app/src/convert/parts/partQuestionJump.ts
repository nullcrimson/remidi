import { centerAndFocus } from '../../ui/reveal';

/**
 * Brings the question about the drum parts of `file` (its `data-part-question`) to the middle of
 * the window and puts focus on its first part.
 */
export function showPartQuestion(file: string): void {
  const question = [...document.querySelectorAll<HTMLElement>('[data-part-question]')]
    .find((el) => el.dataset.partQuestion === file);
  if (question !== undefined) centerAndFocus(question, question.querySelector<HTMLElement>('input'));
}
