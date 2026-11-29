import { RAW_STOPWORDS } from './stopwords'
import { stemEnglish } from './stem'

const IND_V: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo',
  'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o',
}
const IND_M: Record<string, string> = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
}
const IND_C: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh',
  'ष': 'sh', 'स': 's', 'ह': 'h',
}
const NUKTA = '़'
const VIRAMA = '्'
const SIGNS: Record<string, string> = { 'ं': 'n', 'ँ': 'n', 'ः': 'h' }

const NEG = new Set(['nhi', 'nai', 'nahin', 'nahee', 'nahii', 'nahi', 'nhin'])

// Protected domain acronyms that must NOT be mangled by vowel/spelling normalization
export const PROTECTED_ACRONYMS = new Set([
  'ai', 'emi', 'sip', 'upi', 'otp', 'kyc', 'ca', 'mba', 'ias', 'upsc', 'neet', 'jee',
])

export function transliterateDevanagari(input: string): string {
  const ch = [...input.normalize('NFD')]
  let out = ''
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i]
    if (IND_C[c]) {
      out += IND_C[c]
      let j = i + 1
      if (ch[j] === NUKTA) j++
      if (IND_M[ch[j]]) {
        out += IND_M[ch[j]]
        i = j
      } else if (ch[j] === VIRAMA) {
        i = j
      } else {
        out += 'a'
        i = j - 1
      }
    } else if (IND_V[c]) {
      out += IND_V[c]
    } else if (SIGNS[c]) {
      out += SIGNS[c]
    } else if (c !== NUKTA && c !== VIRAMA) {
      out += c
    }
  }
  return out
}

export function normalizeToken(raw: string): string {
  let s = String(raw).toLowerCase()
  if (/[\u0900-\u097F]/.test(s)) {
    s = transliterateDevanagari(s)
  }
  s = s.replace(/[^a-z0-9]/g, '')
  if (!s) return ''
  if (PROTECTED_ACRONYMS.has(s)) return s
  if (NEG.has(s)) return 'nahi'
  s = s
    .replace(/aa+/g, 'a')
    .replace(/ee+/g, 'i')
    .replace(/oo+/g, 'u')
    .replace(/au|ou/g, 'o')
    .replace(/ai/g, 'e')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/ph/g, 'f')
    .replace(/q/g, 'k')
    .replace(/(.)\1+/g, '$1')
  return stemEnglish(s)
}

export const STOPWORDS = new Set(
  RAW_STOPWORDS.map((w) => normalizeToken(w)).filter(Boolean)
)

const HINGLISH_LEXICON: [string[], string[]][] = [
  [['paisa', 'paise', 'pesa', 'pese', 'rupaye', 'paison'], ['money', 'salary']],
  [['bach', 'bachat', 'bachana', 'bachta', 'bachte', 'bachaun', 'bachayen', 'bachae'], ['save']],
  [['kharch', 'kharcha', 'kharche'], ['spend']],
  [['udhaar', 'udhar', 'karz', 'karza', 'karja', 'loan', 'emi'], ['debt', 'emi', 'credit']],
  [['tankhwah', 'pagar', 'vetan'], ['salary']],
  [['badhwa', 'badhana', 'badhani', 'badhwani', 'hike', 'increment'], ['raise', 'salary']],
  [['nivesh', 'sip', 'mutual', 'stock', 'share'], ['invest']],
  [['naukri', 'nokri', 'kaam'], ['job', 'work']],
  [['chhod', 'chod', 'chhodu', 'chodu', 'resign'], ['quit']],
  [['dhandha', 'dhanda', 'vyapar', 'startup'], ['business', 'start', 'capital']],
  [['dar', 'darr', 'darta', 'darti'], ['fear']],
  [['fail', 'haar', 'nakaam'], ['fail']],
  [['neend', 'nind'], ['sleep']],
  [['soch', 'sochta', 'sochti', 'sochna'], ['overthink']],
  [['raat'], ['night']],
  [['thak', 'thaka', 'thaki', 'thakan'], ['tired']],
  [['rishta', 'rishte', 'pyaar', 'pyar'], ['relationship', 'partner']],
  [['shaadi', 'shadi', 'vivah'], ['marriage', 'family']],
  [['ghar', 'gharwale', 'mummy', 'papa', 'parents'], ['family']],
  [['dost', 'dosti', 'yaar'], ['friend']],
  [['akela', 'akeli', 'akelapan'], ['lonely']],
  [['crush', 'gf', 'bf', 'girlfriend', 'boyfriend', 'breakup', 'galat'], ['partner', 'relationship']],
  [['boss', 'senior'], ['manager']],
  [['log', 'logon'], ['people']],
  [['sun', 'sunta', 'sunte', 'sunti', 'sunna'], ['listen', 'ignore']],
  [['baat'], ['talk']],
  [['aage', 'peeche', 'piche'], ['behind']],
  [['reels', 'insta', 'instagram', 'shorts', 'phone', 'padhai'], ['scroll', 'focus', 'phone']],
  [['dhokha', 'scam', 'fraud', 'otp', 'police', 'parcel'], ['scam', 'fraud', 'call']],
  [['biscuit', 'khana', 'label', 'sugar', 'healthy'], ['food', 'label']],
]

const skel = (s: string) => s.replace(/[aeiou]/g, '')
const LEX_N = HINGLISH_LEXICON.map(([keys, vals]) => [keys.map(normalizeToken), vals] as const)

function lexMatch(key: string, tok: string): boolean {
  const kSkel = skel(key)
  return kSkel.length >= 3 ? skel(tok).startsWith(kSkel) : tok === key
}

export function tokenizeForIndex(text: string): string[] {
  return text
    .split(/[\s\p{P}\p{S}]+/u)
    .filter(Boolean)
    .map(normalizeToken)
    .filter((t) => Boolean(t) && !STOPWORDS.has(t))
}

export function expandQueryTokens(query: string): string[] {
  const base = tokenizeForIndex(query)
  const extra: string[] = []
  for (const t of base) {
    for (const [keys, vals] of LEX_N) {
      if (keys.some((k) => lexMatch(k, t))) {
        for (const v of vals) {
          const nv = normalizeToken(v)
          if (nv) extra.push(nv)
        }
      }
    }
  }
  return Array.from(new Set([...base, ...extra]))
}
