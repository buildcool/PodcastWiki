import fs from 'node:fs'
import path from 'node:path'

const WEB_DIR = path.resolve(import.meta.dirname, '..')
const DIST_DIR = path.join(WEB_DIR, 'dist')
const DATA_DIR = path.join(WEB_DIR, 'public', 'data')
const BASE_URL = 'https://buildcool.github.io/PodcastWiki'

if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  console.log('dist/index.html missing; skipping static route generation.')
  process.exit(0)
}

const template = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8')
const bootPath = path.join(DATA_DIR, 'boot.json')
if (!fs.existsSync(bootPath)) {
  fs.copyFileSync(path.join(DIST_DIR, 'index.html'), path.join(DIST_DIR, '404.html'))
  console.log('No boot.json found; wrote 404.html fallback only.')
  process.exit(0)
}

const boot = JSON.parse(fs.readFileSync(bootPath, 'utf8'))

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function writeRouteShell(relRoute, { title, description, ogImage }) {
  let html = template
  html = html.replace(/<title>.*?<\/title>/s, `<title>${esc(title)}</title>`)
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/i,
    `<meta name="description" content="${esc(description)}" />`
  )
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:title" content="${esc(title)}" />`
  )
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:description" content="${esc(description)}" />`
  )
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:image" content="${esc(ogImage)}" />`
  )

  const targetDir = path.join(DIST_DIR, relRoute)
  fs.mkdirSync(targetDir, { recursive: true })
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8')
}

let count = 0
writeRouteShell('pillars', {
  title: 'All Problem Pillars · PodcastWiki',
  description: 'Browse Money, Career, Work & People, Own Income, Mind, Relationships, Health, and Scams.',
  ogImage: `${BASE_URL}/og/home.png`,
})
count++

writeRouteShell('this-week', {
  title: 'This Week in 3 Minutes · PodcastWiki',
  description: '3-minute episode digests with verified timestamps from Figuring Out with Raj Shamani.',
  ogImage: `${BASE_URL}/og/home.png`,
})
count++

writeRouteShell('vault', {
  title: 'Golden Lines & Mental Models Vault · PodcastWiki',
  description: 'Sharp lines from Figuring Out with context boundaries and timestamp clips.',
  ogImage: `${BASE_URL}/og/home.png`,
})
count++

writeRouteShell('journeys', {
  title: 'Guest Journey & Failure Matrix · PodcastWiki',
  description: 'Compare real guest mistakes, timing luck, and repeatable mechanics side-by-side.',
  ogImage: `${BASE_URL}/og/home.png`,
})
count++

writeRouteShell('tracks', {
  title: '5-Minute Curated Learning Tracks · PodcastWiki',
  description: 'Pick your current bottleneck and complete a structured multi-episode sprint.',
  ogImage: `${BASE_URL}/og/home.png`,
})
count++

const tracksPath = path.join(DATA_DIR, 'tracks.json')
if (fs.existsSync(tracksPath)) {
  for (const tr of JSON.parse(fs.readFileSync(tracksPath, 'utf8'))) {
    writeRouteShell(path.join('tracks', tr.slug), {
      title: `${tr.title} · PodcastWiki`,
      description: tr.hinglish_subtitle,
      ogImage: `${BASE_URL}/og/home.png`,
    })
    count++
  }
}

for (const pillar of boot.categories.pillars) {
  writeRouteShell(path.join('pillars', pillar.slug), {
    title: `${pillar.title} (${pillar.hinglish_label}) · PodcastWiki`,
    description: pillar.description,
    ogImage: `${BASE_URL}/og/home.png`,
  })
  count++
}

for (const pb of boot.playbooks) {
  const fullPath = path.join(DATA_DIR, 'playbooks', `${pb.slug}.json`)
  const full = fs.existsSync(fullPath) ? JSON.parse(fs.readFileSync(fullPath, 'utf8')) : null
  writeRouteShell(path.join('playbooks', pb.slug), {
    title: `${pb.their_words_hinglish} · PodcastWiki`,
    description: full?.fact_card_text || pb.their_words_en,
    ogImage: `${BASE_URL}/og/playbook-${pb.slug}.png`,
  })
  count++
}

for (const dg of boot.all_digests) {
  writeRouteShell(path.join('episodes', dg.code), {
    title: `${dg.code} (${dg.guest}) in 3 min · PodcastWiki`,
    description: dg.fact_card_text || dg.one_action,
    ogImage: `${BASE_URL}/og/episode-${dg.code}.png`,
  })
  count++
}

fs.copyFileSync(path.join(DIST_DIR, 'index.html'), path.join(DIST_DIR, '404.html'))
console.log(`Generated ${count} static OG route shells + 404.html`)
