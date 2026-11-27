<script setup>
defineProps({
  label: { type: String, required: true },
  fieldId: { type: String, required: true },
  hint: { type: String, default: '' },
  errorText: { type: String, default: '' },
  visibleError: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
})
</script>

<template>
  <div class="field">
    <label :for="fieldId">
      {{ label }}<span v-if="required" aria-hidden="true"> *</span>
    </label>
    <span v-if="hint" :id="`${fieldId}-hint`" class="hint">{{ hint }}</span>

    <slot :described-by="hint ? `${fieldId}-hint` : ''" :error-id="`${fieldId}-error`" />

    <span :id="`${fieldId}-error`" class="error-msg" :class="{ 'is-visible': visibleError }">
      <span role="img" aria-label="错误">⚠</span> {{ errorText }}
    </span>
  </div>
</template>
