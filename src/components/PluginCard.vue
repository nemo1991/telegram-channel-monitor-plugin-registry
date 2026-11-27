<script setup>
import { computed } from 'vue'
import { CAPABILITIES, CHANNELS, STATUSES } from '../lib/rules.js'

const props = defineProps({
  plugin: { type: Object, required: true },
})
defineEmits(['open'])

const statusLabel = computed(
  () => STATUSES.find((item) => item.value === props.plugin.status)?.label ?? props.plugin.status,
)
const channelLabel = computed(
  () => CHANNELS.find((item) => item.value === props.plugin.channel)?.label ?? props.plugin.channel,
)
const capabilitiesText = computed(() =>
  props.plugin.capabilities
    .map((value) => CAPABILITIES.find((item) => item.value === value)?.label ?? value)
    .join(' · '),
)
const detailHref = computed(() => `?plugin=${encodeURIComponent(props.plugin.id)}`)
</script>

<template>
  <article class="plugin-card">
    <header class="card-header">
      <span class="badge" :data-status="plugin.status">{{ statusLabel }}</span>
      <span class="channel-label">{{ channelLabel }}</span>
    </header>

    <h3 class="card-title">
      <!-- 保留原生 href 供新标签页打开与复制；左键交给 SPA 打开详情并写入深链。 -->
      <a class="card-link" :href="detailHref" @click.prevent="$emit('open', plugin.id)">
        {{ plugin.name }}
      </a>
    </h3>

    <div class="card-content">
      <p class="card-summary">{{ plugin.summary }}</p>
      <p class="card-caps">{{ capabilitiesText }}</p>
    </div>

    <footer class="card-footer">
      <ul class="tag-list" role="list">
        <li v-for="tag in plugin.tags" :key="tag">{{ tag }}</li>
      </ul>
      <span class="card-version">v{{ plugin.version }}</span>
    </footer>
  </article>
</template>
