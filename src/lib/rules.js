// 插件登记条目的唯一校验真源：发布表单与构建期校验共用同一套规则，避免两侧漂移。
// 这里只放纯数据与纯函数，不引入任何 Node API，浏览器与构建脚本都能直接 import。

export const ID_RE = /^[a-z][a-z0-9_-]{2,31}$/
export const SEMVER_RE = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/
export const VERSION_RE = /^\d+\.\d+\.\d+$/
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
export const URL_RE = /^https?:\/\/[^\s]+$/

export const CATEGORIES = ['开发工具', '界面增强', '数据导出', '自动化', '其他']
export const CAPABILITIES = [
  { value: 'events', label: '事件订阅', hint: '订阅 MessageReceived 等领域事件' },
  { value: 'export', label: '导出格式', hint: '注册新的导出格式' },
  { value: 'ui', label: '界面页面', hint: '向导航栏注入页面' },
  { value: 'schedule', label: '定时任务', hint: '通过窄门面登记周期或延时任务' },
  { value: 'cli', label: 'CLI 命令', hint: '独立 entry-point 通道提供子命令' },
]
export const CHANNELS = [
  { value: 'local', label: '本地目录', hint: '<用户数据目录>/plugins/<id>/' },
  { value: 'entry-point', label: 'entry-point', hint: 'pip 安装包注册扩展点' },
]
export const STATUSES = [
  { value: 'active', label: '已发布' },
  { value: 'draft', label: '草稿' },
  { value: 'deprecated', label: '已弃用' },
]

export const REQUIRED_TEXT = [
  ['id', '插件 ID'],
  ['name', '名称'],
  ['summary', '一句话简介'],
  ['description', '详细说明'],
  ['version', '版本'],
  ['minAppVersion', '最低宿主版本'],
  ['author', '作者'],
  ['category', '分类'],
  ['channel', '发现通道'],
  ['repository', '源码地址'],
  ['install', '安装方式'],
  ['license', '许可证'],
  ['status', '状态'],
  ['updatedAt', '更新日期'],
]

export const FIELD_IDS = {
  id: 'field-id',
  name: 'field-name',
  summary: 'field-summary',
  description: 'field-description',
  version: 'field-version',
  minAppVersion: 'field-min-app-version',
  author: 'field-author',
  category: 'field-category',
  capabilities: 'field-capabilities',
  tags: 'field-tags',
  channel: 'field-channel',
  repository: 'field-repository',
  install: 'field-install',
  license: 'field-license',
  status: 'field-status',
  updatedAt: 'field-updated-at',
}

// 校验登记条目（已规范化的最终 JSON 形状），返回 { field, message } 数组。
export function validatePlugin(entry) {
  const errors = []
  const fail = (field, message) => errors.push({ field, message })

  for (const [field, label] of REQUIRED_TEXT) {
    const value = entry?.[field]
    if (typeof value !== 'string' || !value.trim()) fail(field, `请填写${label}`)
  }

  const text = (field) => (typeof entry?.[field] === 'string' ? entry[field].trim() : '')
  if (text('id') && !ID_RE.test(text('id'))) {
    fail('id', 'ID 需以小写字母开头，仅含小写字母、数字、下划线或连字符，长度 3–32。')
  }
  if (text('version') && !SEMVER_RE.test(text('version'))) {
    fail('version', '版本需为语义化版本，例如 1.0.0 或 1.2.0-beta.1。')
  }
  if (text('minAppVersion') && !VERSION_RE.test(text('minAppVersion'))) {
    fail('minAppVersion', '最低宿主版本需为三段数字，例如 3.0.0。')
  }
  if (text('repository') && !URL_RE.test(text('repository'))) {
    fail('repository', '源码地址需为 http:// 或 https:// 开头的完整 URL。')
  }
  if (text('updatedAt') && !DATE_RE.test(text('updatedAt'))) {
    fail('updatedAt', '更新日期需为 YYYY-MM-DD 格式。')
  }
  if (text('category') && !CATEGORIES.includes(text('category'))) {
    fail('category', '请选择列表中的分类。')
  }
  if (text('channel') && !CHANNELS.some((item) => item.value === text('channel'))) {
    fail('channel', '请选择列表中的发现通道。')
  }
  if (text('status') && !STATUSES.some((item) => item.value === text('status'))) {
    fail('status', '请选择列表中的状态。')
  }

  if (!Array.isArray(entry?.capabilities) || entry.capabilities.length === 0) {
    fail('capabilities', '至少勾选一项能力。')
  } else {
    const allowed = CAPABILITIES.map((item) => item.value)
    const unknown = entry.capabilities.filter((item) => !allowed.includes(item))
    if (unknown.length) fail('capabilities', `存在未知能力：${unknown.join('、')}。`)
  }

  if (!Array.isArray(entry?.tags) || entry.tags.length === 0) {
    fail('tags', '至少填写一个标签。')
  } else if (entry.tags.some((tag) => typeof tag !== 'string' || !tag.trim())) {
    fail('tags', '标签不能为空。')
  }

  return errors
}

// 表单字符串 → 登记条目 JSON：统一 trim、拆分标签与能力，保证产出形状固定。
export function toRegistryEntry(form) {
  return {
    id: String(form.id ?? '').trim().toLowerCase(),
    name: String(form.name ?? '').trim(),
    summary: String(form.summary ?? '').trim(),
    description: String(form.description ?? '').trim(),
    version: String(form.version ?? '').trim(),
    minAppVersion: String(form.minAppVersion ?? '').trim(),
    author: String(form.author ?? '').trim(),
    category: String(form.category ?? '').trim(),
    capabilities: Array.isArray(form.capabilities) ? [...form.capabilities] : [],
    tags: String(form.tags ?? '')
      .split(/[,，]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
    channel: String(form.channel ?? '').trim(),
    repository: String(form.repository ?? '').trim(),
    install: String(form.install ?? '').trim(),
    license: String(form.license ?? '').trim(),
    status: String(form.status ?? '').trim(),
    updatedAt: String(form.updatedAt ?? '').trim(),
  }
}

// 登记条目 → 表单字符串，供「以现有插件为基础编辑」使用。
export function toForm(entry) {
  return {
    ...entry,
    tags: Array.isArray(entry.tags) ? entry.tags.join(', ') : '',
  }
}
