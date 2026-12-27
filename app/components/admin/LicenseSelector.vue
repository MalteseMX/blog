<script setup lang="ts">
import { LICENSE_NONE, LICENSE_PRESETS, findLicensePreset } from '~~/shared/utils/license'

const props = withDefaults(
  defineProps<{
    modelValue: string
    mode: 'global' | 'post'
    defaultLicense?: string
    compact?: boolean
  }>(),
  {
    defaultLicense: '',
    compact: false
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const CUSTOM_KEY = '__custom__'

function isCustomValue(val: string): boolean {
  const trimmed = val.trim()
  if (!trimmed) return false
  if (props.mode === 'post' && trimmed === LICENSE_NONE) return false
  return !findLicensePreset(trimmed)
}

const customMode = ref(isCustomValue(props.modelValue))
const customText = ref(isCustomValue(props.modelValue) ? props.modelValue : '')

watch(
  () => props.modelValue,
  (val) => {
    if (isCustomValue(val)) {
      customMode.value = true
      customText.value = val
    } else if (val === '' || (props.mode === 'post' && val === LICENSE_NONE)) {
      if (!customMode.value) customText.value = ''
    } else if (findLicensePreset(val)) {
      customMode.value = false
    }
  }
)

const selectValue = computed(() => {
  if (customMode.value) return CUSTOM_KEY
  return props.modelValue || ''
})

const defaultLabel = computed(() => {
  const raw = (props.defaultLicense || '').trim()
  if (!raw) return '跟随全站默认（未设置）'
  const preset = findLicensePreset(raw)
  return `跟随全站默认（${preset ? preset.name : raw}）`
})

const selectedPreset = computed(() =>
  customMode.value ? null : findLicensePreset(props.modelValue)
)

function onSelectChange(event: Event) {
  const next = (event.target as HTMLSelectElement).value
  if (next === CUSTOM_KEY) {
    customMode.value = true
    emit('update:modelValue', customText.value.trim())
    return
  }
  customMode.value = false
  emit('update:modelValue', next)
}

function onCustomInput(event: Event) {
  const val = (event.target as HTMLInputElement).value
  customText.value = val
  emit('update:modelValue', val)
}

const inputClass = computed(() => (props.compact ? 'admin-input-sm' : 'admin-input'))
</script>

<template>
  <div class="space-y-2">
    <select
      :value="selectValue"
      :class="[inputClass, 'bg-white dark:bg-neutral-950']"
      @change="onSelectChange"
    >
      <option v-if="mode === 'global'" value="">不显示</option>
      <template v-else>
        <option value="">{{ defaultLabel }}</option>
        <option :value="LICENSE_NONE">本文不显示</option>
      </template>

      <option v-for="preset in LICENSE_PRESETS" :key="preset.id" :value="preset.id">
        {{ preset.name }}
      </option>
      <option :value="CUSTOM_KEY">自定义...</option>
    </select>

    <input
      v-if="customMode"
      :value="customText"
      type="text"
      maxlength="200"
      placeholder="输入自定义许可协议或版权声明"
      :class="inputClass"
      @input="onCustomInput"
    />

    <p v-else-if="selectedPreset" class="text-[11px] text-neutral-400 dark:text-neutral-500">
      {{ selectedPreset.description }}
    </p>
  </div>
</template>
