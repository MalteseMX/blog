<script setup lang="ts">
const props = withDefaults(defineProps<{ showLabel?: boolean }>(), {
  showLabel: false
})

const colorMode = useColorMode()
const phase = ref<'idle' | 'setting' | 'rising'>('idle')

const isDark = computed(() => colorMode.value === 'dark')

function toggleTheme() {
  if (phase.value === 'setting') return
  phase.value = 'setting'
  setTimeout(() => {
    colorMode.preference = isDark.value ? 'light' : 'dark'
    phase.value = 'rising'
    setTimeout(() => {
      phase.value = 'idle'
    }, 900)
  }, 420)
}
</script>

<template>
  <button
    type="button"
    class="dark-toggle relative inline-flex items-center cursor-pointer font-medium tracking-wide text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white transition-colors select-none"
    :class="props.showLabel ? 'pl-7' : 'p-1'"
    aria-label="切换浅色或深色主题"
    @click="toggleTheme"
  >
    <ClientOnly>
      <span
        class="horizon relative flex items-center justify-center w-6 h-6 overflow-hidden border-b border-transparent hover:border-neutral-500 dark:hover:border-neutral-400 transition-colors"
        :class="props.showLabel ? 'absolute left-0' : ''"
      >
        <Icon
          v-if="!isDark"
          id="sun-icon"
          name="ri:sun-line"
          class="w-[18px] h-[18px] transition-transform duration-500"
          :class="{ setting: phase === 'setting', rising: phase === 'rising' }"
        />
        <Icon
          v-else
          id="moon-icon"
          name="ri:moon-clear-line"
          class="w-[18px] h-[18px] transition-transform duration-500"
          :class="{ setting: phase === 'setting', rising: phase === 'rising' }"
        />
      </span>
      <template #fallback>
        <span class="w-6 h-6 inline-flex items-center justify-center">
          <Icon name="ri:sun-line" class="w-[18px] h-[18px]" />
        </span>
      </template>
    </ClientOnly>
    <span v-if="props.showLabel" class="hidden sm:inline-block ml-1.5 text-sm">
      {{ isDark ? '夜间' : '日间' }}
    </span>
  </button>
</template>
