<script setup>
defineProps({
  targetId: { type: String, required: true },
  context: { type: String, default: '' },
})
</script>

<template>
  <span class="copy-wrap">
    <button type="button" class="copy-button" command="--copy" :commandfor="targetId">
      <svg class="copy-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M9 9h9v11H9zM6 15H4V4h11v2"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>复制<span v-if="context" class="visually-hidden"> {{ context }}</span></span>
    </button>
    <span class="copy-tip" role="status"></span>
  </span>
</template>
