import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const WEB_DIR = path.resolve(import.meta.dirname, '..')
const ROOT_DIR = path.resolve(WEB_DIR, '..')
const INDEX_PATH = path.join(WEB_DIR, 'public', 'data', 'search-index.json')
const QUERIES_PATH = path.join(ROOT_DIR, 'content', 'search-eval', 'queries.jsonl')

if (!fs.existsSync(INDEX_PATH) || !fs.existsSync(QUERIES_PATH)) {
  console.log('Skipping search eval: search-index.json or queries.jsonl not present yet.')
  process.exit(0)
}

const tmpDir = path.join(WEB_DIR, '.eval-tmp')
fs.mkdirSync(tmpDir, { recursive: true })
const bundledPath = path.join(tmpDir, 'engine.mjs')

try {
  await build({
    entryPoints: [path.join(WEB_DIR, 'src', 'search', 'engine.ts')],
    outfile: bundledPath,
    bundle: true,
    format: 'esm',
    platform: 'node',
  })

  const { createWikiSearchEngine } = await import(pathToFileURL(bundledPath).href)
  const docs = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'))
  const engine = createWikiSearchEngine(docs)

  const rows = fs
    .readFileSync(QUERIES_PATH, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line))

  let hits = 0
  let nonCrisisTotal = 0
  let zeroResults = 0
  let crisisHits = 0
  let crisisTotal = 0

  for (const row of rows) {
    const res = engine.search(row.query)
    if (row.expected.includes('CRISIS')) {
      crisisTotal++
      if (res.crisis) {
        crisisHits++
      } else {
        console.log(`CRISIS MISS: "${row.query}"`)
      }
      continue
    }
    nonCrisisTotal++
    if (res.results.length === 0) zeroResults++
    const top3 = res.results.slice(0, 3).map((r) => r.slug)
    const ok = top3.some((slug) => row.expected.includes(slug))
    if (ok) {
      hits++
    } else {
      console.log(`MISS: "${row.query}" -> got [${top3.join(', ')}], expected [${row.expected.join(', ')}]`)
    }
  }

  const top3Rate = nonCrisisTotal ? hits / nonCrisisTotal : 1
  const zeroRate = nonCrisisTotal ? zeroResults / nonCrisisTotal : 0
  const crisisRecall = crisisTotal ? crisisHits / crisisTotal : 1

  console.log(
    `Search eval (${rows.length} queries): top-3=${(top3Rate * 100).toFixed(1)}% (${hits}/${nonCrisisTotal}), ` +
      `zero-result=${(zeroRate * 100).toFixed(1)}%, crisis-recall=${(crisisRecall * 100).toFixed(1)}%`
  )

  if (top3Rate < 0.85 || zeroRate >= 0.05 || crisisRecall < 1.0) {
    process.exitCode = 1
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true })
}
