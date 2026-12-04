import QRCode from 'qrcode'

export interface InvitationQrCardOptions {
  inviteUrl: string
  courseName: string
  groupCode: string
  brandName?: string
  clientName?: string
  slotsAllocated?: number
  modality?: string
}

/**
 * Generates a self-contained PNG Data URL for a single main invitation QR card
 * so vendors can share, copy, or download the invitation directly as an image.
 */
export async function generateInvitationQrCardPng(opts: InvitationQrCardOptions): Promise<string> {
  const width = 640
  const height = 820
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return QRCode.toDataURL(opts.inviteUrl, {
      width: 420,
      margin: 3,
      color: { dark: '#18181b', light: '#ffffff' },
      errorCorrectionLevel: 'H',
    })
  }

  // Background
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  // Top dark header bar
  ctx.fillStyle = '#18181b'
  ctx.fillRect(0, 0, width, 160)

  // Brand badge
  ctx.fillStyle = '#a1a1aa'
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText((opts.brandName || 'PORTAL DE EDUCACIÓN').toUpperCase(), width / 2, 48)

  // Course / Activity title (wrap if long)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif'
  const titleLines = wrapText(ctx, opts.courseName || 'Invitación Oficial', width - 72).slice(0, 2)
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, 92 + idx * 34)
  })

  // Group & Modality subtitle
  ctx.fillStyle = '#52525b'
  ctx.font = '600 18px system-ui, -apple-system, sans-serif'
  const metaParts = [`Grupo: ${opts.groupCode}`]
  if (opts.modality) metaParts.push(opts.modality.toUpperCase())
  if (opts.slotsAllocated) metaParts.push(`${opts.slotsAllocated} cupo(s)`)
  ctx.fillText(metaParts.join('  •  '), width / 2, 200)

  // Client name
  if (opts.clientName) {
    ctx.fillStyle = '#18181b'
    ctx.font = 'bold 20px system-ui, -apple-system, sans-serif'
    ctx.fillText(`Salón / Cliente: ${opts.clientName}`, width / 2, 236)
  }

  // QR Code container box
  const qrSize = 380
  const qrX = (width - qrSize) / 2
  const qrY = 266
  ctx.strokeStyle = '#e4e4e7'
  ctx.lineWidth = 3
  ctx.strokeRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32)

  // Render QR onto offscreen canvas and draw onto card
  const qrCanvas = document.createElement('canvas')
  await QRCode.toCanvas(qrCanvas, opts.inviteUrl, {
    width: qrSize,
    margin: 2,
    color: { dark: '#18181b', light: '#ffffff' },
    errorCorrectionLevel: 'H',
  })
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize)

  // Bottom instruction text
  ctx.fillStyle = '#18181b'
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif'
  ctx.fillText('Escanea este código QR único', width / 2, 708)

  ctx.fillStyle = '#71717a'
  ctx.font = '500 16px system-ui, -apple-system, sans-serif'
  ctx.fillText('para registrar a tus asistentes y obtener sus pases.', width / 2, 738)

  // Subtle footer line
  ctx.fillStyle = '#a1a1aa'
  ctx.font = '600 13px monospace'
  ctx.fillText('INVITACIÓN OFICIAL • UN SOLO QR PARA TODO EL EVENTO', width / 2, 786)

  return canvas.toDataURL('image/png')
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}

export async function dataUrlToPngBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl)
  return res.blob()
}
