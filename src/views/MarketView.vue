<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import registry from '../generated/registry.json'
import PluginCard from '../components/PluginCard.vue'
import PluginDetailDialog from '../components/PluginDetailDialog.vue'
import { CAPABILITIES, CATEGORIES } from '../lib/rules.js'

const plugins = registry.plugins

const query = ref('')
const category = ref('')
const selectedCapabilities = ref([])
const sortBy = ref('updated')
const activeId = ref(null)

const filtered = computed(() => {
  const needle = query.value.trim().toLocaleLowerCase('zh-CN')
  const matched = plugins.filter((plugin) => {
    if (
      needle &&
      ![plugin.name, plugin.summary, plugin.description, ...plugin.tags]
        .join(' ')
        .toLocaleLowerCase('zh-CN')
        .includes(needle)
    ) {
      return false
    }
    if (category.value && plugin.category !== category.value) return false
    if (
      selectedCapabilities.value.length &&
      !selectedCapabilities.value.every((value) => plugin.capabilities.includes(value))
    ) {
      return false
    }
    return true
  })

  const sorted = [...matched]
  if (sortBy.value === 'name') {
    sorted.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
  } else if (sortBy.value === 'version') {
    sorted.sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }))
  } else {
    sorted.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
  }
  return sorted
})

// 结果数属于频繁变化的区域：延迟播报，避免屏幕阅读器在用户逐字输入时不断打断。
const announcedCount = ref(filtered.value.length)
let announceTimer
watch(filtered, (value) => {
  clearTimeout(announceTimer)
  announceTimer = setTimeout(() => {
    announcedCount.value = value.length
  }, 300)
})

const activePlugin = computed(() => plugins.find((plugin) => plugin.id === activeId.value) ?? null)

function readDeepLink() {
  const id = new URLSearchParams(location.search).get('plugin')
  activeId.value = plugins.some((plugin) => plugin.id === id) ? id : null
}
readDeepLink()
window.addEventListener('popstate', readDeepLink)

function openDetail(id) {
  activeId.value = id
  const url = new URL(location.href)
  url.searchParams.set('plugin', id)
  history.replaceState({}, '', url)
}

function closeDetail() {
  activeId.value = null
  const url = new URL(location.href)
  url.searchParams.delete('plugin')
  history.replaceState({}, '', url)
}

function resetFilters() {
  query.value = ''
  category.value = ''
  selectedCapabilities.value = []
  sortBy.value = 'updated'
}

onUnmounted(() => {
  clearTimeout(announceTimer)
  window.removeEventListener('popstate', readDeepLink)
})
</script>

<template>
  <div class="page-head">
    <h1>插件市场</h1>
    <p>发现并了解 tgmonitor 插件。插件经 PR 登记到本仓库，构建时读取登记数据。</p>
  </div>

  <search class="filter-panel">
    <form @submit.prevent>
      <p class="filter-hint">筛选条件即时生效。</p>

      <div class="field search-field">
        <label for="plugin-search">搜索</label>
        <input
          id="plugin-search"
          v-model="query"
          type="search"
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          placeholder="名称、简介、说明或标签"
        />
      </div>

      <div class="filter-row">
        <div class="field">
          <label for="category-filter">分类</label>
          <select id="category-filter" v-model="category">
            <option value="">全部分类</option>
            <option v-for="item in CATEGORIES" :key="item" :value="item">{{ item }}</option>
          </select>
        </div>

        <div class="field">
          <label for="sort-by">排序</label>
          <select id="sort-by" v-model="sortBy">
            <option value="updated">最近更新</option>
            <option value="name">名称</option>
            <option value="version">版本</option>
          </select>
        </div>
      </div>

      <fieldset class="cap-filter">
        <legend>能力</legend>
        <div class="checkbox-row">
          <label v-for="item in CAPABILITIES" :key="item.value">
            <input v-model="selectedCapabilities" type="checkbox" :value="item.value" />
            <span>{{ item.label }}</span>
          </label>
        </div>
      </fieldset>

      <button type="button" class="button subtle" @click="resetFilters">重置筛选</button>
    </form>
  </search>

  <p class="result-count" role="status">当前显示 {{ announcedCount }} 个插件</p>

  <ul v-if="filtered.length" class="plugin-grid" role="list">
    <li v-for="plugin in filtered" :key="plugin.id">
      <PluginCard :plugin="plugin" @open="openDetail" />
    </li>
  </ul>
  <p v-else class="empty-state">
    没有匹配的插件。试试清空搜索词，或点击「重置筛选」。
  </p>

  <PluginDetailDialog :plugin="activePlugin" @close="closeDetail" />
</template>
