import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => entry.parentPath.slice(4) + '/' + entry.name)
  .sort()
const worker = readFileSync('src/sw.js', 'utf8')
const digest = createHash('sha256').update(worker)
for (const path of files)
  digest.update(path).update(readFileSync('dist' + path))
writeFileSync(
  'dist/sw.js',
  [
    'const cacheName = "stormwing-' + digest.digest('hex').slice(0, 16) + '"',
    'const shell = ' + JSON.stringify(files),
    worker,
  ].join('\n'),
)
