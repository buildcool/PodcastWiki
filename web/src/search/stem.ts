/**
 * Lightweight English suffix stemmer so "save"/"saving"/"savings" and
 * "invest"/"investing" collapse to the same token cleanly.
 */
export function stemEnglish(token: string): string {
  if (token.length <= 4) return token
  if (token.endsWith('ings') && token.length > 6) return token.slice(0, -4)
  if (token.endsWith('ing') && token.length > 5) {
    const base = token.slice(0, -3)
    if (base.endsWith('tt') || base.endsWith('nn') || base.endsWith('pp') || base.endsWith('rr')) {
      return base.slice(0, -1)
    }
    return base
  }
  if (token.endsWith('ies') && token.length > 5) return `${token.slice(0, -3)}y`
  if (token.endsWith('es') && token.length > 5 && !token.endsWith('ses')) return token.slice(0, -2)
  if (token.endsWith('s') && token.length > 4 && !token.endsWith('ss')) return token.slice(0, -1)
  if (token.endsWith('ed') && token.length > 5) return token.slice(0, -2)
  return token
}
