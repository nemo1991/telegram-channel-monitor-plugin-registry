<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { CAPABILITIES, CHANNELS, STATUSES } from '../lib/rules.js'

const props = defineProps({
  plugin: { type: Object, default: null },
})
const emit = defineEmits(['close'])
const dialogRef = ref(null)
let cleanup = () => {}

const openIfNeeded = () => {
  const dialog = dialogRef.value
  if (dialog && props.plugin && !dialog.open) dialog.showModal()
}

watch(
  () => props.plugin,
  (value) => {
    const dialog = dialogRef.value
    if (!dialog) return
    if (value) openIfNeeded()
    else if (dialog.open) dialog.close()
  },
  { flush: 'post' },
)

onMounted(() => {
  // 深链 ?plugin=<id> 在首屏就要打开对话框。
  openIfNeeded()

  const dialog = dialogRef.value
  if ('closedBy' in HTMLDialogElement.prototype) return

  // 不支持 closedby="any" 时降级：用坐标判断按下与抬起是否都落在 backdrop 上，
  // 避免把拖拽文本结束在背景上的操作误判为关闭。
  let pressedOutside = false
  const outside = (event) => {
    const rect = dialog.getBoundingClientRect()
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
  }
  const onPointerDown = (event) => {
    pressedOutside = outside(event)
  }
  const onPointerUp = (event) => {
    if (pressedOutside && outside(event)) dialog.close()
  }
  dialog.addEventListener('pointerdown', onPointerDown)
  dialog.addEventListener('pointerup', onPointerUp)
  cleanup = () => {
    dialog.removeEventListener('pointerdown', onPointerDown)
    dialog.removeEventListener('pointerup', onPointerUp)
  }
})
onUnmounted(cleanup)

const labelOf = (list, value) => list.find((item) => item.value === value)?.label ?? value
</script>

<template>
  <dialog
    ref="dialogRef"
    class="detail-dialog"
    closedby="any"
    aria-labelledby="detail-title"
    @close="emit('close')"
  >
    <template v-if="plugin">
      <h1 id="detail-title">{{ plugin.name }}</h1>
      <p class="detail-summary">{{ plugin.summary }}</p>

      <dl class="detail-meta">
        <div><dt>版本</dt><dd>v{{ plugin.version }}</dd></div>
        <div><dt>最低宿主版本</dt><dd>{{ plugin.minAppVersion }}</dd></div>
        <div><dt>作者</dt><dd>{{ plugin.author }}</dd></div>
        <div><dt>分类</dt><dd>{{ plugin.category }}</dd></div>
        <div><dt>发现通道</dt><dd>{{ labelOf(CHANNELS, plugin.channel) }}</dd></div>
        <div><dt>状态</dt><dd>{{ labelOf(STATUSES, plugin.status) }}</dd></div>
        <div><dt>许可证</dt><dd>{{ plugin.license }}</dd></div>
        <div><dt>更新日期</dt><dd>{{ plugin.updatedAt }}</dd></div>
      </dl>

      <h2>能力</h2>
      <ul class="detail-caps" role="list">
        <li v-for="value in plugin.capabilities" :key="value">
          {{ labelOf(CAPABILITIES, value) }} <code>{{ value }}</code>
        </li>
      </ul>

      <h2>说明</h2>
      <p class="detail-description">{{ plugin.description }}</p>

      <h2>安装</h2>
      <pre class="detail-install"><code>{{ plugin.install }}</code></pre>

      <p>
        <a :href="plugin.repository" target="_blank" rel="noopener noreferrer">
          查看源码<span class="visually-hidden">（在新窗口打开）</span>
        </a>
      </p>

      <form method="dialog">
        <button class="button primary" autofocus>关闭</button>
      </form>
    </template>
  </dialog>
</template>
