// Match textarea/JavaScript string length (UTF-16 code units), including whitespace.
export const PASTED_TEXT_LIMIT = 4000;

export function pastedTextExcess(text: string): number {
  return Math.max(0, text.length - PASTED_TEXT_LIMIT);
}
