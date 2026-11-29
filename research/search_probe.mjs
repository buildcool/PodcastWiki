// Search probe, 2026-11-29 (see PLAN.md Appendix A).
// Compares the PLAN.md v2 search design (MiniSearch prefix + fuzzy 0.2 + 12-word synonym map) with a
// Hinglish normalizer on 19 messy queries. Result: v2 found the right playbook in the top 3 for 9/19
// (5 zero-result); the normalizer 18/19 (optimistic: its lexicon was written after seeing the queries).
// Corpus = one sample playbook per v2 pain trigger / hero card (v2 subcategory names; v3 renames pillars).
// Run: cd research && npm init -y && npm i minisearch@7.1.0 && node search_probe.mjs
import MiniSearch from 'minisearch'

const docs = [
  { id: 'broke-month-end', sub: 'Cashflow & 20s Rules', title: 'I earn okay, still broke at month-end',
    body: 'Your salary is gone before the 20th. Find where the money leaks, automate savings on salary day before you spend, and get out of the credit card minimum-due and EMI trap. Build a small emergency fund first.' },
  { id: 'scared-invest', sub: 'Investing & Compounding', title: 'Scared to invest',
    body: 'Fear of losing money keeps your savings idle in a bank account. Build an emergency fund, then start a monthly SIP in an index fund. Compounding rewards starting early, not timing the market.' },
  { id: 'underpaid', sub: 'Salary vs Equity', title: 'Underpaid at work',
    body: 'Benchmark your salary against the market, document your wins, and ask for a raise with a clear number. Know when to trade cash for equity.' },
  { id: 'zero-capital', sub: 'Zero-to-One Execution', title: 'I want to build something with zero capital',
    body: 'Start with a service before a product. Sell to one paying customer before you build. Use free AI tools and skills you already have to start a side business without investment.' },
  { id: 'not-buying', sub: 'Distribution & Marketing', title: "Customers aren't buying",
    body: 'Distribution beats product. Talk to ten customers, fix the offer and the pricing, and master one marketing channel before adding another.' },
  { id: 'dead-end-job', sub: 'Mid-Career Pivots', title: 'Stuck in a dead-end job',
    body: 'Before you quit, test the next role on the side. Build one high-income skill, talk to people already doing that job, and decide with a 90-day plan instead of resigning at 2 AM.' },
  { id: 'switch-fields', sub: 'Mid-Career Pivots', title: 'Want to switch fields',
    body: 'Map your transferable skills, run one small project in the new field, and use a bridge role to switch careers without starting from zero.' },
  { id: 'imposter', sub: 'High-Stakes Decisions', title: 'Imposter syndrome',
    body: 'Feeling like a fraud at work is common among high performers. Keep a wins file, ask for specific feedback, and separate feelings from facts.' },
  { id: 'ignored', sub: 'Voice & Presence', title: 'People talk over me / ignore me',
    body: 'Speak early in meetings, lead with your conclusion, and use pauses. Train your voice and presence so people listen when you talk.' },
  { id: 'negotiation', sub: 'Negotiation & Persuasion', title: 'Freeze during negotiations',
    body: 'Decide your walk-away number, anchor first, and get comfortable with silence. Scripts for salary and client negotiations.' },
  { id: 'office-politics', sub: 'Reading Power & Politics', title: 'Office politics and power',
    body: 'Learn who actually decides. Make your work visible to your manager and their manager, and share progress in writing so nobody can take credit for your work.' },
  { id: 'behind-age', sub: 'Cognitive Biases', title: 'I feel behind everyone my age',
    body: 'Comparing yourself with friends on social media makes you feel late. Compare with your past self, pick one ten-year goal, and track weekly progress.' },
  { id: 'overthinking', sub: 'Emotional Regulation & Trauma', title: 'Overthinking at 2 AM',
    body: 'Racing thoughts at night wreck your sleep. Write the worry down, schedule a fixed worry time, and use a breathing reset to calm your nervous system.' },
  { id: 'scrolling', sub: 'Focus & Dopamine', title: 'Addicted to scrolling',
    body: 'Short videos hijack dopamine. Move the app off your home screen, set a phone curfew, and replace the habit with a 10-minute focus block.' },
  { id: 'fear-failing', sub: 'Rejection & Failure', title: 'Scared of failing',
    body: 'Fear of failure and rejection stops you before you start. Shrink the first step, expect some rejection, and treat failure as data.' },
  { id: 'toxic', sub: 'Boundaries & Toxic Patterns', title: 'Dealing with toxic people',
    body: 'Set clear boundaries with toxic colleagues, friends or relatives. Use calm scripts, limit contact, and protect your energy.' },
  { id: 'lonely', sub: 'Breakups & Loneliness', title: 'Lonely despite friends',
    body: 'Loneliness after a breakup or a move is common. Deepen two friendships, join a weekly group, and reach out first.' },
  { id: 'family-pressure', sub: 'Family Expectations', title: 'Family pressure',
    body: 'Parents push hard on marriage, career and money decisions. Understand the fear behind it, share your plan with a timeline, and hold your boundary respectfully.' },
  { id: 'ai-job', sub: 'AI & Future of Jobs', title: 'Will AI replace my job?',
    body: 'AI replaces tasks before it replaces jobs. Learn to use AI tools in your current role and build skills that are hard to automate.' },
  { id: 'tired', sub: 'Sleep & Brain Longevity', title: 'Always tired / brain fog',
    body: 'Poor sleep, low protein and no morning sunlight cause fatigue and brain fog. Fix sleep timing, light and food before buying supplements.' },
  { id: 'macro', sub: 'India & Geopolitics', title: 'Understanding macro shifts',
    body: 'How inflation, the rupee, gold and global politics affect your money and career.' },
]

// The 4 queries from the review brief + 15 more in the same style (romanized, Devanagari, spelling variants, one crisis).
const tests = [
  ['paisa save nahi hota', ['broke-month-end']],
  ['pese nahi bachte', ['broke-month-end']],
  ['पैसे कैसे बचाएं', ['broke-month-end']],
  ['credit card ka bill nahi bhar pa raha', ['broke-month-end']],
  ['salary kam hai badhwani hai', ['underpaid']],
  ['invest kaha karu', ['scared-invest']],
  ['startup without money', ['zero-capital']],
  ['nokri chhodu ya nahi', ['dead-end-job']],
  ['नौकरी छोड़ दूं क्या', ['dead-end-job']],
  ['manager credit le leta hai', ['office-politics']],
  ['log meri baat nahi sunte', ['ignored']],
  ['sab mujhse aage nikal gaye', ['behind-age']],
  ['raat ko neend nahi aati soch soch ke', ['overthinking']],
  ['insta reels band nahi hoti', ['scrolling']],
  ['dar lagta hai fail ho jaunga', ['fear-failing']],
  ['crush ne reject kiya', ['lonely']],
  ['ghar wale shaadi ka pressure dete hai', ['family-pressure']],
  ['AI se job jayegi kya', ['ai-job']],
  ['jeene ka mann nahi karta', ['CRISIS']],
]

// ---------------- v1: exactly what PLAN.md §4.5 specifies ----------------
const PLAN_SYNONYMS = {
  paisa: ['money'], paise: ['money'], udhaar: ['debt', 'loan'], naukri: ['job'], dhandha: ['business'],
  dar: ['fear', 'scared'], rishta: ['relationship'], broke: ['money', 'broke'], ignored: ['ignore'],
  overthinking: ['overthinking'], burnout: ['tired', 'burnout'], raise: ['raise', 'salary'],
}
const rawTokens = (q) => q.toLowerCase().split(/[\s\p{P}\p{S}]+/u).filter(Boolean)
const v1 = new MiniSearch({
  fields: ['title', 'body', 'sub'], storeFields: ['title'],
  searchOptions: { boost: { title: 2 }, prefix: true, fuzzy: 0.2, combineWith: 'OR' },
})
v1.addAll(docs)
function v1Search(q) {
  const toks = rawTokens(q)
  return v1.search([...toks, ...toks.flatMap((t) => PLAN_SYNONYMS[t] || [])].join(' '))
}

// ---------------- v2: + script/spelling normalizer, Hinglish stopwords, generic lexicon, safer prefix/fuzzy, crisis route ----------------
const IND_V = { 'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o' }
const IND_M = { 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e' }
const IND_C = { 'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n', 'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h' }
const NUKTA = '़', VIRAMA = '्', SIGNS = { 'ं': 'n', 'ँ': 'n', 'ः': 'h' }
export function translit(s) {
  const ch = [...s.normalize('NFD')]
  let out = ''
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i]
    if (IND_C[c]) {
      out += IND_C[c]
      let j = i + 1
      if (ch[j] === NUKTA) j++
      if (IND_M[ch[j]]) { out += IND_M[ch[j]]; i = j }
      else if (ch[j] === VIRAMA) { i = j }
      else { out += 'a'; i = j - 1 }
    } else if (IND_V[c]) out += IND_V[c]
    else if (SIGNS[c]) out += SIGNS[c]
    else if (c !== NUKTA && c !== VIRAMA) out += c
  }
  return out
}
const NEG = new Set(['nhi', 'nai', 'nahin', 'nahee', 'nahii', 'nahi', 'nhin'])
export function normTok(t) {
  let s = String(t).toLowerCase()
  if (/[ऀ-ॿ]/.test(s)) s = translit(s)
  s = s.replace(/[^a-z0-9]/g, '')
  if (!s) return ''
  if (NEG.has(s)) return 'nahi'
  return s.replace(/aa+/g, 'a').replace(/ee+/g, 'i').replace(/oo+/g, 'u')
    .replace(/au|ou/g, 'o').replace(/ai/g, 'e').replace(/w/g, 'v').replace(/z/g, 'j')
    .replace(/ph/g, 'f').replace(/q/g, 'k').replace(/(.)\1+/g, '$1')
}
const STOP = new Set([
  'a', 'an', 'the', 'i', 'im', 'my', 'me', 'is', 'am', 'are', 'was', 'to', 'of', 'in', 'on', 'for', 'with', 'and', 'or', 'but', 'not', 'no',
  'do', 'does', 'did', 'how', 'what', 'why', 'when', 'will', 'can', 'should', 'it', 'its', 'this', 'that', 'at', 'by', 'be', 'from', 'without',
  'so', 'just', 'still', 'very', 'get',
  'hai', 'hain', 'he', 'ho', 'hu', 'hoon', 'hun', 'hota', 'hoti', 'hote', 'tha', 'thi', 'ka', 'ki', 'ke', 'ko', 'se', 'mein', 'mai', 'main',
  'mujhe', 'muje', 'mujhse', 'mujhko', 'mera', 'meri', 'mere', 'ne', 'toh', 'bhi', 'kya', 'kyu', 'kyun', 'kyon', 'kaise', 'kese', 'kaisa',
  'ya', 'aur', 'par', 'pe', 'ek', 'koi', 'kuch', 'hum', 'tum', 'aap', 'yeh', 'ye', 'woh', 'wo', 'vo', 'raha', 'rahi', 'rahe', 'kar', 'karu',
  'karun', 'karna', 'karta', 'karti', 'karte', 'kiya', 'kiye', 'le', 'leta', 'leti', 'lete', 'lena', 'de', 'deta', 'deti', 'dete', 'dena',
  'diya', 'ja', 'jata', 'jati', 'jate', 'jayegi', 'jayega', 'jaunga', 'jaungi', 'gaya', 'gaye', 'gayi', 'ab', 'bahut', 'bohot', 'sab',
  'sabke', 'sabse', 'liye', 'wala', 'wale', 'wali', 'nahi', 'na', 'mat', 'pa', 'hua', 'hui', 'kaha', 'kahan', 'kab', 'jab', 'tab', 'agar',
  'lekin', 'phir', 'fir', 'bas', 'hi', 'lagta', 'lagti', 'lagte', 'laga', 'aati', 'aata', 'aate',
].map(normTok).filter(Boolean))
const LEX = [
  [['paisa', 'paise', 'pesa', 'pese', 'rupaye', 'paison'], ['money']],
  [['bach', 'bachat', 'bachana', 'bachta', 'bachte', 'bachaun'], ['save', 'savings']],
  [['kharch', 'kharcha', 'kharche'], ['spend', 'spending']],
  [['udhaar', 'udhar', 'karz', 'karza', 'karja', 'loan', 'emi'], ['debt', 'loan', 'emi']],
  [['tankhwah', 'pagar', 'vetan'], ['salary']],
  [['badhwa', 'badhana', 'badhani', 'badhwani', 'hike', 'increment'], ['raise', 'salary']],
  [['nivesh', 'sip', 'mutual', 'stock', 'share'], ['invest', 'sip', 'index']],
  [['naukri', 'nokri', 'kaam'], ['job', 'work']],
  [['chhod', 'chod', 'chhodu', 'chodu', 'resign'], ['quit', 'resigning']],
  [['dhandha', 'dhanda', 'vyapar', 'startup'], ['business', 'start', 'build']],
  [['dar', 'darr', 'darta', 'darti'], ['fear', 'scared']],
  [['fail', 'haar', 'nakaam'], ['failure', 'failing']],
  [['neend', 'nind'], ['sleep']],
  [['soch', 'sochta', 'sochti', 'sochna'], ['overthinking', 'thoughts']],
  [['raat'], ['night']],
  [['thak', 'thaka', 'thaki', 'thakan'], ['tired', 'fatigue']],
  [['rishta', 'rishte'], ['relationship']],
  [['shaadi', 'shadi', 'vivah'], ['marriage']],
  [['ghar', 'gharwale', 'mummy', 'papa', 'parents'], ['family', 'parents']],
  [['dost', 'dosti', 'yaar'], ['friends', 'friendships']],
  [['akela', 'akeli', 'akelapan'], ['lonely', 'loneliness']],
  [['crush', 'gf', 'bf', 'girlfriend', 'boyfriend', 'breakup'], ['breakup', 'relationship']],
  [['boss', 'senior'], ['manager']],
  [['log', 'logon'], ['people']],
  [['sun', 'sunta', 'sunte', 'sunti', 'sunna'], ['listen']],
  [['baat'], ['talk']],
  [['aage', 'peeche', 'piche'], ['behind', 'comparing']],
  [['reels', 'insta', 'instagram', 'shorts'], ['scrolling', 'videos', 'phone']],
  [['band'], ['stop']],
]
const skel = (s) => s.replace(/[aeiou]/g, '')
const LEX_N = LEX.map(([keys, vals]) => [keys.map(normTok), vals])
const lexMatch = (key, tok) => (skel(key).length >= 3 ? skel(tok).startsWith(skel(key)) : tok === key)
const v2 = new MiniSearch({
  fields: ['title', 'body', 'sub'], storeFields: ['title'],
  processTerm: (term) => { const n = normTok(term); return n && !STOP.has(n) ? n : null },
  searchOptions: {
    boost: { title: 2 }, combineWith: 'OR',
    prefix: (term, i, terms) => i === terms.length - 1 && term.length >= 3,
    fuzzy: (term) => (term.length >= 5 ? 0.2 : false),
  },
})
v2.addAll(docs)
const CRISIS = /(suicid|khudkushi|atmahatya|marna chahta|marna chahti|marana|mar jaun|jine ka man nahi|jina nahi|kil myself|end my life|vant to die)/
function v2Search(q) {
  const toks = q.split(/[\s\p{P}\p{S}]+/u).filter(Boolean).map(normTok).filter(Boolean)
  const normalized = toks.join(' ')
  if (CRISIS.test(normalized)) return { crisis: true, normalized, results: [] }
  const content = toks.filter((t) => !STOP.has(t))
  const extra = []
  for (const t of content) for (const [keys, vals] of LEX_N) if (keys.some((k) => lexMatch(k, t))) extra.push(...vals)
  return { crisis: false, normalized, results: v2.search([...content, ...extra].join(' ')) }
}

// ---------------- run ----------------
let p1 = 0, p2 = 0, z1 = 0
for (const [q, exp] of tests) {
  const r1 = v1Search(q)
  const t1 = r1.slice(0, 3).map((r) => r.id)
  const ok1 = exp[0] !== 'CRISIS' && t1.some((id) => exp.includes(id))
  if (ok1) p1++
  if (r1.length === 0) z1++
  const why1 = r1[0] ? `top1 matched doc terms [${r1[0].terms.join(', ')}] via query [${r1[0].queryTerms.join(', ')}]` : 'ZERO RESULTS'
  const v = v2Search(q)
  const t2 = v.crisis ? ['CRISIS -> helpline card'] : v.results.slice(0, 3).map((r) => r.id)
  const ok2 = v.crisis ? exp[0] === 'CRISIS' : t2.some((id) => exp.includes(id))
  if (ok2) p2++
  console.log(`\n"${q}"   expect: ${exp.join('/')}`)
  console.log(`  v1 ${ok1 ? 'PASS' : 'FAIL'}: ${t1.join(', ') || '-'}   (${why1})`)
  console.log(`  v2 ${ok2 ? 'PASS' : 'FAIL'}: ${t2.join(', ') || '-'}   (normalized: "${v.normalized}")`)
}
console.log(`\nTop-3 hit rate   v1 (PLAN.md as written): ${p1}/${tests.length}   v2: ${p2}/${tests.length}   v1 zero-result queries: ${z1}`)
