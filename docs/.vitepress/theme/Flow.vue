<script setup>
import { computed } from 'vue'

// A row of steps. Each step is "kind | title | detail", kind being one of:
// you (a person decides), auto (asks only when needed), run (an agent works), opt (only in some runs).
const props = defineProps({
  steps: { type: Array, required: true },
  label: { type: String, default: 'Steps, in order' },
  // One step per line, for steps whose detail is a full sentence.
  stacked: { type: Boolean, default: false }
})

const names = {
  you: 'You decide',
  auto: 'Asks only if needed',
  run: 'KAIROS works',
  opt: 'Only in some runs'
}

const items = computed(() =>
  props.steps.map((step) => {
    const [kind, title, detail] = step.split('|').map((part) => part.trim())
    return { kind, title, detail }
  })
)
</script>

<template>
  <ol :class="['k-flow', { 'k-stacked': stacked }]" :aria-label="label">
    <li v-for="(item, i) in items" :key="i" :class="['k-step', `k-${item.kind}`]">
      <span class="k-kind">{{ names[item.kind] }}</span>
      <strong>{{ item.title }}</strong>
      <span v-if="item.detail" class="k-detail">{{ item.detail }}</span>
    </li>
  </ol>
</template>
