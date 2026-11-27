<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import MarketView from './views/MarketView.vue'
import PublishView from './views/PublishView.vue'

const route = ref(location.hash || '#/')
const onHashChange = () => {
  route.value = location.hash || '#/'
}
window.addEventListener('hashchange', onHashChange)
onUnmounted(() => window.removeEventListener('hashchange', onHashChange))

const isPublish = computed(() => route.value.startsWith('#/publish'))

watch(
  isPublish,
  (value) => {
    document.title = value
      ? '发布管理 | tgmonitor 插件登记处'
      : '插件市场 | tgmonitor 插件登记处'
  },
  { immediate: true },
)
</script>

<template>
  <a class="skip-link visually-hidden" href="#main">跳到主要内容</a>

  <header class="site-header">
    <div class="shell header-inner">
      <a class="brand" href="#/">tgmonitor <span>插件登记处</span></a>
      <nav aria-label="主导航">
        <ul class="nav-list" role="list">
          <li>
            <a href="#/" :aria-current="isPublish ? undefined : 'page'">插件市场</a>
          </li>
          <li>
            <a href="#/publish" :aria-current="isPublish ? 'page' : undefined">发布管理</a>
          </li>
        </ul>
      </nav>
    </div>
  </header>

  <main id="main" class="shell main-content" tabindex="-1">
    <MarketView v-if="!isPublish" />
    <PublishView v-else />
  </main>

  <footer class="site-footer">
    <div class="shell">静态 Git 驱动 · 发布即提 PR · 插件契约 3.0.0</div>
  </footer>
</template>
