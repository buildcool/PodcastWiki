function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

export function downloadPersonalCardPng(options: {
  eyebrow: string
  headline: string
  body: string
  footer: string
  filename: string
}): void {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Warm paper background
  ctx.fillStyle = '#FAF8F4'
  ctx.fillRect(0, 0, 1080, 1350)

  // Subtle card frame
  ctx.fillStyle = '#FFFFFF'
  ctx.strokeStyle = '#E5DFD3'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(64, 64, 952, 1222, 32)
  ctx.fill()
  ctx.stroke()

  // Accent bar
  ctx.fillStyle = '#D97706'
  ctx.fillRect(120, 140, 120, 10)

  ctx.fillStyle = '#B45309'
  ctx.font = '700 30px system-ui, sans-serif'
  ctx.fillText(options.eyebrow.toUpperCase(), 120, 210)

  ctx.fillStyle = '#171614'
  ctx.font = '700 58px system-ui, sans-serif'
  let y = 310
  for (const line of wrapLines(ctx, options.headline, 840)) {
    ctx.fillText(line, 120, y)
    y += 76
  }

  y += 36
  ctx.fillStyle = '#44403C'
  ctx.font = '500 38px system-ui, sans-serif'
  for (const line of wrapLines(ctx, options.body, 840)) {
    ctx.fillText(line, 120, y)
    y += 56
  }

  ctx.fillStyle = '#78716C'
  ctx.font = '600 28px system-ui, sans-serif'
  ctx.fillText(options.footer, 120, 1200)

  const link = document.createElement('a')
  link.download = options.filename
  link.href = canvas.toDataURL('image/png')
  link.click()
}
