import { loadRegistry } from './lib/registry.mjs'

const { plugins, errors } = await loadRegistry()

if (errors.length) {
  console.error(`✗ 登记数据校验失败，共 ${errors.length} 项：`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

console.log(`✓ ${plugins.length} 个插件条目通过校验`)
