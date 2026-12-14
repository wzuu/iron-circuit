import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
const result = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  legalComments: 'inline',
})
await mkdir('dist', { recursive: true })
const font = await readFile(
  'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2',
)
const ofl = await readFile('node_modules/@fontsource/barlow-condensed/LICENSE', 'utf8')
const css = await readFile('src/ui.css', 'utf8')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
const page = `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no"><meta name="theme-color" content="#101416"><title>铸锋 · IRON CIRCUIT</title><link rel="icon" href="data:,"><style>/* ${ofl} */ @font-face{font-family:Barlow;src:url(data:font/woff2;base64,${font.toString('base64')}) format('woff2');font-weight:100 1000}${css}</style></head><body><div id="boot"><strong>IRON CIRCUIT</strong><i></i><span>正在准备 01 号铸造厂</span></div><canvas id="view"></canvas><div id="app"></div><div id="modal"></div><div id="toast"></div><script>window.addEventListener('error',()=>{const boot=document.querySelector('#boot span');if(boot)boot.textContent='载入失败，请使用支持 WebGL 2 的现代浏览器并启用图形加速。'});/* Three.js: ${license} */${result.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></body></html>`
await writeFile('dist/index.html', page)
