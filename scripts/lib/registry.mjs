import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { validatePlugin } from '../../src/lib/rules.js'

export const ROOT = resolve(import.meta.dirname, '../..')
export const PLUGINS_DIR = join(ROOT, 'registry', 'plugins')

// 读取并校验 registry/plugins/*.json。错误统一收集，一次报全，便于 PR 作者修完再提。
export async function loadRegistry() {
  const errors = []
  let files
  try {
    files = await readdir(PLUGINS_DIR)
  } catch (error) {
    return { plugins: [], errors: [`无法读取 ${PLUGINS_DIR}: ${error.message}`] }
  }

  const names = files.filter((name) => name.endsWith('.json')).sort()
  if (names.length === 0) errors.push('registry/plugins/ 下没有任何 .json 条目。')

  const plugins = []
  const seenIds = new Set()

  for (const name of names) {
    let entry
    try {
      entry = JSON.parse(await readFile(join(PLUGINS_DIR, name), 'utf8'))
    } catch (error) {
      errors.push(`${name}: JSON 解析失败 — ${error.message}`)
      continue
    }

    for (const { field, message } of validatePlugin(entry)) {
      errors.push(`${name}: ${field} — ${message}`)
    }

    if (typeof entry?.id === 'string' && entry.id.trim()) {
      const id = entry.id.trim()
      if (seenIds.has(id)) errors.push(`${name}: id 重复 — ${id}`)
      seenIds.add(id)
      if (`${id}.json` !== name) errors.push(`${name}: 文件名必须与 id 一致（应为 ${id}.json）`)
    }

    plugins.push(entry)
  }

  plugins.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
  return { plugins, errors }
}
