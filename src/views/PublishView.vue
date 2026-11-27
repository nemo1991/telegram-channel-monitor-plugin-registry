<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import registry from '../generated/registry.json'
import FieldRow from '../components/FieldRow.vue'
import CopyButton from '../components/CopyButton.vue'
import {
  CAPABILITIES,
  CATEGORIES,
  CHANNELS,
  FIELD_IDS,
  STATUSES,
  toForm,
  toRegistryEntry,
  validatePlugin,
} from '../lib/rules.js'
import { initFieldAnnouncer } from '../lib/validation-aria.js'

const REPO_BASE = 'https://github.com/forcetone/tgmonitor-plugin-registry'
const existing = registry.plugins

const form = reactive(
  toForm({
    id: '',
    name: '',
    summary: '',
    description: '',
    version: '1.0.0',
    minAppVersion: '3.0.0',
    author: '',
    category: '开发工具',
    capabilities: [],
    tags: [],
    channel: 'local',
    repository: '',
    install: '',
    license: 'MIT',
    status: 'draft',
    updatedAt: new Date().toISOString().slice(0, 10),
  }),
)

const formRef = ref(null)
const tagDraft = ref('')
const customErrors = ref({})
const errorSummary = ref([])
const resultMessage = ref('')
let announcer

const ID_TO_FIELD = Object.fromEntries(
  Object.entries(FIELD_IDS).map(([field, id]) => [id, field]),
)

const STATIC_ERRORS = {
  id: '请填写合法 ID：小写字母开头，仅含小写字母、数字、下划线或连字符。',
  name: '请填写名称。',
  summary: '请填写一句话简介。',
  description: '请填写详细说明。',
  version: '请填写语义化版本，例如 1.0.0。',
  minAppVersion: '请填写三段数字版本，例如 3.0.0。',
  author: '请填写作者。',
  category: '请选择分类。',
  capabilities: '至少勾选一项能力。',
  tags: '至少添加一个标签。',
  channel: '请选择发现通道。',
  repository: '请填写 http(s) 开头的源码地址。',
  install: '请填写安装方式。',
  license: '请填写许可证。',
  status: '请选择状态。',
  updatedAt: '请选择更新日期。',
}

const errorTextFor = (field) => customErrors.value[field] ?? STATIC_ERRORS[field] ?? '请检查该字段。'

const entry = computed(() => toRegistryEntry(form))
const jsonText = computed(() => JSON.stringify(entry.value, null, 2))
const duplicateId = computed(() => existing.some((plugin) => plugin.id === entry.value.id))
const tagList = computed(() =>
  String(form.tags)
    .split(/[,，]/)
    .map((tag) => tag.trim())
    .filter(Boolean),
)

const publishTarget = computed(() => {
  const id = entry.value.id
  if (!id) return null
  if (duplicateId.value) {
    return {
      label: '打开现有条目',
      href: `${REPO_BASE}/edit/main/registry/plugins/${encodeURIComponent(id)}.json`,
      note: '该 ID 已登记：复制生成结果，替换文件内容后提交 PR。',
    }
  }
  const url = new URL(`${REPO_BASE}/new/main`)
  url.searchParams.set('filename', `registry/plugins/${id}.json`)
  url.searchParams.set('value', `${jsonText.value}\n`)
  return {
    label: '创建 PR',
    href: url.toString(),
    note: '将打开 GitHub 新文件页并预填内容。',
  }
})

// IME 安全：中文/日文输入时 Enter 常用于确认候选词，不能当成「添加标签」。
function addTag(event) {
  if (event.key !== 'Enter') return
  event.preventDefault()
  if (event.isComposing || event.keyCode === 229) return
  commitTag()
}

function commitTag() {
  const parts = tagDraft.value
    .split(/[,，]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
  if (!parts.length) return
  form.tags = [...new Set([...tagList.value, ...parts])].join(', ')
  tagDraft.value = ''
}

function removeTag(tag) {
  form.tags = tagList.value.filter((item) => item !== tag).join(', ')
}

// input 事件只负责清除已经修正的错误，不在逐字输入时新增报错。
function clearFieldError(event) {
  const element = event.target
  if (!element?.setCustomValidity) return
  element.setCustomValidity('')
  const field = ID_TO_FIELD[element.id]
  if (field && customErrors.value[field]) {
    const next = { ...customErrors.value }
    delete next[field]
    customErrors.value = next
  }
}

function onSubmit() {
  const formElement = formRef.value
  if (!formElement) return

  const errors = validatePlugin(entry.value)
  if (duplicateId.value && !errors.some((error) => error.field === 'id')) {
    errors.push({
      field: 'id',
      message: '该 ID 已登记，请使用下方「以它为基础编辑」提交更新。',
    })
  }

  formElement.querySelectorAll('input, select, textarea').forEach((element) => {
    element.setCustomValidity('')
  })

  const messages = {}
  for (const { field, message } of errors) {
    messages[field] = message
    const element = formElement.querySelector(`#${FIELD_IDS[field] ?? ''}`)
    element?.setCustomValidity(message)
  }
  customErrors.value = messages
  errorSummary.value = errors
  announcer?.syncAll()

  if (errors.length) {
    resultMessage.value = ''
    // 浏览器把焦点移到第一个无效字段，其错误随即被屏幕阅读器朗读。
    formElement.reportValidity()
    return
  }

  resultMessage.value = '校验通过：可复制 JSON 或创建 PR。'
}

function fillFrom(plugin) {
  Object.assign(form, toForm(plugin))
  tagDraft.value = ''
  customErrors.value = {}
  errorSummary.value = []
  resultMessage.value = `已载入「${plugin.name}」，修改后生成更新内容。`
  nextTick(() => announcer?.syncAll())
}

onMounted(() => {
  announcer = initFieldAnnouncer(formRef.value)
})
onUnmounted(() => announcer?.destroy())
</script>

<template>
  <div class="page-head">
    <h1>发布管理</h1>
    <p>
      这里不直接写数据库：填写信息后生成本仓库的
      <code>registry/plugins/&lt;id&gt;.json</code>，由 PR 完成审核与发布。
    </p>
  </div>

  <div class="publish-layout">
    <form
      ref="formRef"
      class="panel publish-form"
      aria-labelledby="publish-title"
      novalidate
      @submit.prevent="onSubmit"
      @input="clearFieldError"
    >
      <h2 id="publish-title">插件信息</h2>
      <p class="panel-note">带 <span aria-hidden="true">*</span> 的字段为必填。</p>

      <div v-if="errorSummary.length" class="error-summary" role="alert">
        <h3>有 {{ errorSummary.length }} 项需要修正</h3>
        <ul>
          <li v-for="error in errorSummary" :key="error.field">{{ error.message }}</li>
        </ul>
      </div>

      <FieldRow
        label="插件 ID"
        field-id="field-id"
        hint="小写字母开头，3–32 位；同时作为 JSON 文件名。"
        :error-text="errorTextFor('id')"
        required
        v-slot="{ describedBy, errorId }"
      >
        <input
          id="field-id"
          v-model="form.id"
          type="text"
          required
          pattern="[a-z][a-z0-9_-]{2,31}"
          maxlength="32"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          aria-invalid="false"
          :aria-describedby="describedBy"
          :data-error="errorId"
        />
      </FieldRow>

      <FieldRow
        label="名称"
        field-id="field-name"
        :error-text="errorTextFor('name')"
        required
        v-slot="{ describedBy, errorId }"
      >
        <input
          id="field-name"
          v-model="form.name"
          type="text"
          required
          maxlength="80"
          aria-invalid="false"
          :aria-describedby="describedBy"
          :data-error="errorId"
        />
      </FieldRow>

      <FieldRow
        label="一句话简介"
        field-id="field-summary"
        hint="展示在卡片上，建议不超过 60 字。"
        :error-text="errorTextFor('summary')"
        required
        v-slot="{ describedBy, errorId }"
      >
        <input
          id="field-summary"
          v-model="form.summary"
          type="text"
          required
          maxlength="120"
          aria-invalid="false"
          :aria-describedby="describedBy"
          :data-error="errorId"
        />
      </FieldRow>

      <FieldRow
        label="详细说明"
        field-id="field-description"
        hint="介绍能力、依赖与限制，展示在详情页。"
        :error-text="errorTextFor('description')"
        required
        v-slot="{ describedBy, errorId }"
      >
        <textarea
          id="field-description"
          v-model="form.description"
          required
          rows="4"
          aria-invalid="false"
          :aria-describedby="describedBy"
          :data-error="errorId"
        ></textarea>
      </FieldRow>

      <div class="filter-row">
        <FieldRow
          label="版本"
          field-id="field-version"
          hint="例如 1.0.0"
          :error-text="errorTextFor('version')"
          required
          v-slot="{ describedBy, errorId }"
        >
          <input
            id="field-version"
            v-model="form.version"
            type="text"
            required
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            aria-invalid="false"
            :aria-describedby="describedBy"
            :data-error="errorId"
          />
        </FieldRow>

        <FieldRow
          label="最低宿主版本"
          field-id="field-min-app-version"
          hint="插件契约 3.0.0 起"
          :error-text="errorTextFor('minAppVersion')"
          required
          v-slot="{ describedBy, errorId }"
        >
          <input
            id="field-min-app-version"
            v-model="form.minAppVersion"
            type="text"
            required
            pattern="\d+\.\d+\.\d+"
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            aria-invalid="false"
            :aria-describedby="describedBy"
            :data-error="errorId"
          />
        </FieldRow>
      </div>

      <div class="filter-row">
        <FieldRow
          label="作者"
          field-id="field-author"
          :error-text="errorTextFor('author')"
          required
          v-slot="{ describedBy, errorId }"
        >
          <input
            id="field-author"
            v-model="form.author"
            type="text"
            required
            maxlength="80"
            aria-invalid="false"
            :aria-describedby="describedBy"
            :data-error="errorId"
          />
        </FieldRow>

        <FieldRow
          label="分类"
          field-id="field-category"
          :error-text="errorTextFor('category')"
          required
          v-slot="{ describedBy, errorId }"
        >
          <select
            id="field-category"
            v-model="form.category"
            required
            aria-invalid="false"
            :aria-describedby="describedBy"
            :data-error="errorId"
          >
            <option v-for="item in CATEGORIES" :key="item" :value="item">{{ item }}</option>
          </select>
        </FieldRow>
      </div>

      <fieldset class="field">
        <legend>能力<span aria-hidden="true"> *</span></legend>
        <span id="field-capabilities-hint" class="hint">至少勾选一项；CLI 走独立 entry-point 通道。</span>
        <div class="checkbox-row">
          <label v-for="(item, index) in CAPABILITIES" :key="item.value" :title="item.hint">
            <input
              v-model="form.capabilities"
              :id="index === 0 ? FIELD_IDS.capabilities : undefined"
              type="checkbox"
              :value="item.value"
              aria-invalid="false"
              :aria-describedby="index === 0 ? `${FIELD_IDS.capabilities}-hint` : undefined"
              :data-error="index === 0 ? `${FIELD_IDS.capabilities}-error` : undefined"
            />
            <span>{{ item.label }}</span>
          </label>
          <span
            :id="`${FIELD_IDS.capabilities}-error`"
            class="error-msg"
            :class="{ 'is-visible': Boolean(customErrors.capabilities) }"
          >
            <span role="img" aria-label="错误">⚠</span> {{ errorTextFor('capabilities') }}
          </span>
        </div>
      </fieldset>

      <FieldRow
        label="标签"
        field-id="field-tags"
        hint="输入后按 Enter 或点「添加」；输入法确认候选词不会误添加。"
        :error-text="errorTextFor('tags')"
        :visible-error="Boolean(customErrors.tags)"
        required
        v-slot="{ describedBy, errorId }"
      >
        <div class="tag-editor">
          <input
            id="field-tags"
            v-model="tagDraft"
            type="text"
            aria-invalid="false"
            :aria-describedby="describedBy"
            :data-error="errorId"
            @keydown="addTag"
          />
          <button type="button" class="button subtle" @click="commitTag">添加标签</button>
        </div>
        <ul v-if="tagList.length" class="tag-chips" role="list">
          <li v-for="tag in tagList" :key="tag" class="tag-chip">
            {{ tag }}
            <button type="button" @click="removeTag(tag)">
              <span aria-hidden="true">×</span>
              <span class="visually-hidden">移除标签 {{ tag }}</span>
            </button>
          </li>
        </ul>
      </FieldRow>

      <div class="filter-row">
        <FieldRow
          label="发现通道"
          field-id="field-channel"
          :error-text="errorTextFor('channel')"
          required
          v-slot="{ describedBy, errorId }"
        >
          <select
            id="field-channel"
            v-model="form.channel"
            required
            aria-invalid="false"
            :aria-describedby="describedBy"
            :data-error="errorId"
          >
            <option v-for="item in CHANNELS" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
        </FieldRow>

        <FieldRow
          label="状态"
          field-id="field-status"
          :error-text="errorTextFor('status')"
          required
          v-slot="{ describedBy, errorId }"
        >
          <select
            id="field-status"
            v-model="form.status"
            required
            aria-invalid="false"
            :aria-describedby="describedBy"
            :data-error="errorId"
          >
            <option v-for="item in STATUSES" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
        </FieldRow>
      </div>

      <FieldRow
        label="源码地址"
        field-id="field-repository"
        hint="http(s) 开头的完整 URL。"
        :error-text="errorTextFor('repository')"
        required
        v-slot="{ describedBy, errorId }"
      >
        <input
          id="field-repository"
          v-model="form.repository"
          type="url"
          required
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          aria-invalid="false"
          :aria-describedby="describedBy"
          :data-error="errorId"
        />
      </FieldRow>

      <div class="filter-row">
        <FieldRow
          label="许可证"
          field-id="field-license"
          :error-text="errorTextFor('license')"
          required
          v-slot="{ describedBy, errorId }"
        >
          <input
            id="field-license"
            v-model="form.license"
            type="text"
            required
            maxlength="40"
            aria-invalid="false"
            :aria-describedby="describedBy"
            :data-error="errorId"
          />
        </FieldRow>

        <FieldRow
          label="更新日期"
          field-id="field-updated-at"
          :error-text="errorTextFor('updatedAt')"
          required
          v-slot="{ describedBy, errorId }"
        >
          <input
            id="field-updated-at"
            v-model="form.updatedAt"
            type="date"
            required
            aria-invalid="false"
            :aria-describedby="describedBy"
            :data-error="errorId"
          />
        </FieldRow>
      </div>

      <FieldRow
        label="安装方式"
        field-id="field-install"
        hint="写清复制路径与启用入口，用户照做即可。"
        :error-text="errorTextFor('install')"
        required
        v-slot="{ describedBy, errorId }"
      >
        <textarea
          id="field-install"
          v-model="form.install"
          required
          rows="3"
          aria-invalid="false"
          :aria-describedby="describedBy"
          :data-error="errorId"
        ></textarea>
      </FieldRow>

      <button type="submit" class="button primary">校验并生成</button>
    </form>

    <aside class="panel preview-panel" aria-labelledby="preview-title">
      <h2 id="preview-title">生成结果</h2>
      <p class="panel-note">内容实时反映了左侧表单，校验通过后即可提交。</p>

      <pre class="preview-code"><code id="publish-json">{{ jsonText }}</code></pre>

      <div class="preview-actions">
        <CopyButton target-id="publish-json" context="JSON" />
        <a
          v-if="publishTarget"
          class="button primary"
          :href="publishTarget.href"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ publishTarget.label }}<span class="visually-hidden">（在新窗口打开）</span>
        </a>
      </div>

      <p v-if="publishTarget" class="panel-note">{{ publishTarget.note }}</p>
      <p class="status-message" role="status">{{ resultMessage }}</p>
    </aside>
  </div>

  <section aria-labelledby="existing-title">
    <h2 id="existing-title">已登记插件</h2>
    <p class="panel-note">载入现有条目作为模板，修改后提交更新 PR。</p>
    <ul class="existing-list" role="list">
      <li v-for="plugin in existing" :key="plugin.id" class="existing-item">
        <div>
          <strong>{{ plugin.name }}</strong>
          <small>{{ plugin.id }} · v{{ plugin.version }} · {{ plugin.author }}</small>
        </div>
        <button type="button" class="button subtle" @click="fillFrom(plugin)">
          以它为基础编辑<span class="visually-hidden"> {{ plugin.name }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>
