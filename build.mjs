import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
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
  return (await read('src/index.html'))
    .replace('/* styles */', () => content('.css'))
    .replace('/* game */', () => content('.js'))
    .replace('<!-- licenses -->', () => '<!--\n' + licenses.join('\n') + '\n-->')
}

await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', await bundle())
if (process.argv.includes('--serve')) {
  createServer(async (req, res) => {
    if (req.url !== '/') return res.writeHead(404).end()
    try {
      const body = await bundle()
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(body)
    } catch (error) {
      res.writeHead(500).end(error.message)
    }
  }).listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173'))
}
