import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { loadRegistry, ROOT } from './lib/registry.mjs'

const { plugins, errors } = await loadRegistry()

if (errors.length) {
  console.error(`✗ 登记数据校验失败，共 ${errors.length} 项：`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

const outputDir = join(ROOT, 'src', 'generated')
await mkdir(outputDir, { recursive: true })
await writeFile(
  join(outputDir, 'registry.json'),
  `${JSON.stringify({ generatedAt: new Date().toISOString(), plugins }, null, 2)}\n`,
  'utf8',
)

console.log(`✓ 已生成 src/generated/registry.json（${plugins.length} 个插件）`)
