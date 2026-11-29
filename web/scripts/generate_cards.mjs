import fs from 'node:fs'
import path from 'node:path'
import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'

const WEB_DIR = path.resolve(import.meta.dirname, '..')
const DIST_DIR = path.join(WEB_DIR, 'dist')
const DATA_DIR = path.join(WEB_DIR, 'public', 'data')

const FONT_CANDIDATES = [
  'C:\\Windows\\Fonts\\arial.ttf',
  'C:\\Windows\\Fonts\\segoeui.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
  '/System/Library/Fonts/Supplemental/Arial.ttf',
]

function loadFontBuffer() {
  for (const p of FONT_CANDIDATES) {
    if (fs.existsSync(p)) {
      return fs.readFileSync(p)
    }
  }
  return null
}

const fontData = loadFontBuffer()
if (!fontData) {
  console.log('No TTF font found for satori card generation; skipping.')
  process.exit(0)
}

const bootPath = path.join(DATA_DIR, 'boot.json')
if (!fs.existsSync(bootPath) || !fs.existsSync(DIST_DIR)) {
  console.log('Missing boot.json or dist/; skipping card generation.')
  process.exit(0)
}

const boot = JSON.parse(fs.readFileSync(bootPath, 'utf8'))
const ogDir = path.join(DIST_DIR, 'og')
const cardsDir = path.join(DIST_DIR, 'cards')
fs.mkdirSync(ogDir, { recursive: true })
fs.mkdirSync(cardsDir, { recursive: true })

async function renderCard({ eyebrow, title, body, footer, width, height, outPath }) {
  const svg = await satori(
    {
      type: 'div',
      props: {
        style: {
          width: `${width}px`,
          height: `${height}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#FAF8F4',
          padding: width > 1100 ? '56px 64px' : '84px 76px',
          fontFamily: 'Sans',
          border: '12px solid #E7E0D3',
        },
        children: [
          {
            type: 'div',
            props: {
              style: { display: 'flex', flexDirection: 'column', gap: '20px' },
              children: [
                {
                  type: 'div',
                  props: {
                    style: {
                      fontSize: width > 1100 ? 22 : 28,
                      fontWeight: 700,
                      color: '#B45309',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                    },
                    children: eyebrow,
                  },
                },
                {
                  type: 'div',
                  props: {
                    style: {
                      fontSize: width > 1100 ? 44 : 56,
                      fontWeight: 700,
                      lineHeight: 1.2,
                      color: '#171614',
                    },
                    children: title,
                  },
                },
                {
                  type: 'div',
                  props: {
                    style: {
                      fontSize: width > 1100 ? 28 : 36,
                      lineHeight: 1.4,
                      color: '#44403C',
                    },
                    children: body,
                  },
                },
              ],
            },
          },
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                borderTop: '2px solid #E7E0D3',
                paddingTop: '20px',
                fontSize: width > 1100 ? 20 : 26,
                color: '#78716C',
              },
              children: [
                { type: 'span', props: { children: footer } },
                { type: 'span', props: { children: 'PodcastWiki · Figuring Out' } },
              ],
            },
          },
        ],
      },
    },
    {
      width,
      height,
      fonts: [{ name: 'Sans', data: fontData, weight: 400, style: 'normal' }],
    }
  )

  const png = new Resvg(svg).render().asPng()
  fs.writeFileSync(outPath, png)
  return png.length
}

const OG_BUDGET = 200 * 1024
let rendered = 0

const homeBytes = await renderCard({
  eyebrow: 'Figuring Out with Raj Shamani · Problem Wiki',
  title: 'Get a usable answer in 3 minutes — backed by timestamps.',
  body: 'Hinglish-first tools, scripts, 7-day sprints, and 3-minute weekly episode digests.',
  footer: 'buildcool.github.io/PodcastWiki',
  width: 1200,
  height: 630,
  outPath: path.join(ogDir, 'home.png'),
})
if (homeBytes > OG_BUDGET) throw new Error(`home.png ${homeBytes} > 200 KB`)
rendered++

for (const pb of boot.playbooks) {
  const fullPath = path.join(DATA_DIR, 'playbooks', `${pb.slug}.json`)
  const full = fs.existsSync(fullPath) ? JSON.parse(fs.readFileSync(fullPath, 'utf8')) : null
  const body = full?.fact_card_text || pb.their_words_en
  const ogBytes = await renderCard({
    eyebrow: `Playbook · ${pb.subcategory}`,
    title: pb.their_words_en,
    body,
    footer: `playbooks/${pb.slug}`,
    width: 1200,
    height: 630,
    outPath: path.join(ogDir, `playbook-${pb.slug}.png`),
  })
  if (ogBytes > OG_BUDGET) throw new Error(`playbook-${pb.slug}.png ${ogBytes} > 200 KB`)
  await renderCard({
    eyebrow: `Playbook · ${pb.subcategory}`,
    title: pb.their_words_en,
    body,
    footer: `buildcool.github.io/PodcastWiki/playbooks/${pb.slug}/`,
    width: 1080,
    height: 1350,
    outPath: path.join(cardsDir, `playbook-${pb.slug}.png`),
  })
  rendered += 2
}

for (const dg of boot.all_digests) {
  const body = dg.fact_card_text || dg.one_action
  const ogBytes = await renderCard({
    eyebrow: `${dg.code} · ${dg.guest}`,
    title: '3-Minute Episode Digest',
    body,
    footer: `episodes/${dg.code}`,
    width: 1200,
    height: 630,
    outPath: path.join(ogDir, `episode-${dg.code}.png`),
  })
  if (ogBytes > OG_BUDGET) throw new Error(`episode-${dg.code}.png ${ogBytes} > 200 KB`)
  await renderCard({
    eyebrow: `${dg.code} · ${dg.guest}`,
    title: '3-Minute Takeaway Card',
    body,
    footer: `buildcool.github.io/PodcastWiki/episodes/${dg.code}/`,
    width: 1080,
    height: 1350,
    outPath: path.join(cardsDir, `episode-${dg.code}.png`),
  })
  rendered += 2
}

console.log(`Generated ${rendered} PNG cards & OG images under dist/ (all <= 200 KB OG budget).`)
