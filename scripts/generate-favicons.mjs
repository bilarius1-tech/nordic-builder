import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

function encodeIcoFromPngs(pngBuffers, sizes) {
  if (!Array.isArray(pngBuffers) || !Array.isArray(sizes) || pngBuffers.length !== sizes.length) {
    throw new Error('encodeIcoFromPngs: pngBuffers and sizes must be arrays of equal length')
  }

  const count = pngBuffers.length
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type: 1 = icon
  header.writeUInt16LE(count, 4) // image count

  const dirEntries = []
  let imageOffset = 6 + 16 * count

  for (let i = 0; i < count; i++) {
    const size = sizes[i]
    const png = pngBuffers[i]
    const entry = Buffer.alloc(16)

    // Width/Height: 0 means 256
    entry.writeUInt8(size >= 256 ? 0 : size, 0)
    entry.writeUInt8(size >= 256 ? 0 : size, 1)
    entry.writeUInt8(0, 2) // palette
    entry.writeUInt8(0, 3) // reserved

    // Planes + bitCount are not used for PNG icons by most readers, but keep sane values.
    entry.writeUInt16LE(1, 4) // planes
    entry.writeUInt16LE(32, 6) // bit count

    entry.writeUInt32LE(png.length, 8) // bytes in resource
    entry.writeUInt32LE(imageOffset, 12) // offset

    dirEntries.push(entry)
    imageOffset += png.length
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers])
}

const root = path.resolve(process.cwd())
const fotosDir = path.join(root, 'fotos')
const webRootDir = root

const svgPath = path.join(fotosDir, 'favicon.svg')

async function writePng(outName, size) {
  const svg = await fs.readFile(svgPath)
  const outPath = path.join(fotosDir, outName)
  const buf = await sharp(svg).resize(size, size, { fit: 'cover' }).png({ quality: 90 }).toBuffer()
  await fs.writeFile(outPath, buf)
  // Also publish into web root for immediate use
  await fs.writeFile(path.join(webRootDir, outName), buf)
  return outPath
}

async function writeIco(outName) {
  const svg = await fs.readFile(svgPath)
  const sizes = [16, 32, 48]
  const pngs = await Promise.all(
    sizes.map((s) => sharp(svg).resize(s, s, { fit: 'cover' }).png({ quality: 90 }).toBuffer())
  )

  const ico = encodeIcoFromPngs(pngs, sizes)
  const outPath = path.join(fotosDir, outName)
  await fs.writeFile(outPath, ico)
  await fs.writeFile(path.join(webRootDir, outName), ico)
  return outPath
}

async function main() {
  const withRobots = process.argv.includes('--with-robots') || process.argv.includes('--robots')
  await fs.access(svgPath)

  await writePng('favicon-32x32.png', 32)
  await writeIco('favicon.ico')
  await writePng('apple-touch-icon.png', 180)
  await writePng('android-chrome-192x192.png', 192)
  await writePng('android-chrome-512x512.png', 512)

  // Publish SVG itself into web root
  const svg = await fs.readFile(svgPath)
  await fs.writeFile(path.join(webRootDir, 'favicon.svg'), svg)

  const manifest = {
    name: 'Nordic Builder',
    short_name: 'Nordic Builder',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#2C5F2D',
    icons: [
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
  }

  const manifestText = JSON.stringify(manifest, null, 2) + '\n'
  await fs.writeFile(path.join(fotosDir, 'site.webmanifest'), manifestText, 'utf8')
  await fs.writeFile(path.join(webRootDir, 'site.webmanifest'), manifestText, 'utf8')

  if (withRobots) {
    // Simple robots.txt (adjust as needed)
    const robots = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /account',
      'Disallow: /users',
      'Disallow: /__block-previews',
      'Disallow: /editor',
      'Sitemap: https://nordic-builder.ru/sitemap.xml.php',
      '',
    ].join('\n')

    await fs.writeFile(path.join(fotosDir, 'robots.txt'), robots, 'utf8')
    await fs.writeFile(path.join(webRootDir, 'robots.txt'), robots, 'utf8')
  }

  console.log(`Favicons generated in fotos/${withRobots ? ' (robots included)' : ''}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
