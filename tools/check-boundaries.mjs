import { readdirSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../src')
const errors = []
function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = resolve(directory, entry.name)
    return entry.isDirectory() ? files(path) : /\.tsx?$/.test(entry.name) ? [path] : []
  })
}
function parts(path) { return relative(root, path).split(sep) }
for (const file of files(root)) {
  const source = parts(file)
  const text = readFileSync(file, 'utf8')
  const imports = text.matchAll(/\b(?:from\s*|import\s*\(\s*|import\s*)['"]([^'"]+)['"]/g)
  for (const [, specifier] of imports) {
    if (!specifier.startsWith('.')) continue
    const target = parts(resolve(dirname(file), specifier))
    const crossFeature = source[0] === 'features' && target[0] === 'features' && source[1] !== target[1]
    const sharedInward = source[0] === 'shared' && ['features', 'demo'].includes(target[0])
    const demoInward = source[0] === 'demo' && target[0] === 'features'
    if (crossFeature || sharedInward || demoInward) {
      errors.push(relative(root, file) + ' imports ' + specifier)
    }
  }
}
if (errors.length) {
  console.error('Dependency boundary violations:\n' + errors.join('\n'))
  process.exitCode = 1
} else {
  console.log('Dependency boundaries passed.')
}
