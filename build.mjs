import { build } from 'esbuild'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'

const read = (path) => readFile(path, 'utf8')
const licenses = await Promise.all(
  ['three', '@fontsource-variable/dm-sans', '@fontsource/barlow-condensed'].map((name) =>
    read('node_modules/' + name + '/LICENSE'),
  ),
)

async function bundle() {
  const result = await build({
    entryPoints: ['src/main.js', 'src/style.css'],
    bundle: true,
    write: false,
    outdir: 'dist',
    format: 'iife',
    target: 'es2020',
    minify: true,
    loader: { '.webp': 'dataurl', '.mp3': 'binary', '.woff2': 'dataurl' },
  })
  const content = (ext) => result.outputFiles.find((f) => f.path.endsWith(ext)).text
  const html = (await read('src/index.html'))
    .replace('/* game */', () => content('.js'))
    .replace('<!-- licenses -->', () => '<!--\n' + licenses.join('\n') + '\n-->')
  const css = content('.css')
  // Keep embedded artwork out of Clarity snapshots on Pages. Offline play still needs just one file.
  return {
    css,
    pages: html.replace('<!-- styles -->', '<link rel="stylesheet" href="./style.css" />'),
    standalone: html.replace('<!-- styles -->', () => '<style>' + css + '</style>'),
  }
}

await mkdir('dist/pages', { recursive: true })
const release = await bundle()
await Promise.all([
  writeFile('dist/index.html', release.standalone),
  writeFile('dist/pages/index.html', release.pages),
  writeFile('dist/pages/style.css', release.css),
  copyFile('src/analytics.html', 'dist/pages/analytics.html'),
])
if (process.argv.includes('--serve')) {
  createServer(async (req, res) => {
    if (req.url !== '/') return res.writeHead(404).end()
    try {
      const { standalone: body } = await bundle()
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(body)
    } catch (error) {
      res.writeHead(500).end(error.message)
    }
  }).listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173'))
}
