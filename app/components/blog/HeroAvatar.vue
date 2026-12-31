<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { HeroAvatarLayer } from '~~/shared/types/blog'

const props = withDefaults(
  defineProps<{
    layers?: HeroAvatarLayer[]
    src?: string
    alt?: string
    scope?: 'window' | 'self'
  }>(),
  {
    layers: () => [],
    src: '',
    alt: 'Maltese',
    scope: 'window'
  }
)

interface NormalizedLayer {
  key: string
  url: string
  depth: number
  overflow: boolean
  isBase: boolean
}

const effectiveLayers = computed<NormalizedLayer[]>(() => {
  const valid = (props.layers || [])
    .filter((l) => Boolean(l?.url?.trim()))
    .map((l, idx) => ({
      key: `${idx}-${l.url}`,
      url: l.url.trim(),
      depth: Number.isFinite(l.depth) ? l.depth : 0.6,
      overflow: Boolean(l.overflow),
      isBase: idx === 0 && !l.overflow
    }))

  if (valid.length) return valid
  if (props.src?.trim()) {
    return [
      {
        key: `fallback-${props.src}`,
        url: props.src.trim(),
        depth: -0.5,
        overflow: false,
        isBase: true
      }
    ]
  }
  return []
})

const clippedLayers = computed(() => effectiveLayers.value.filter((l) => !l.overflow))
const floatingLayers = computed(() => effectiveLayers.value.filter((l) => l.overflow))

const rootRef = ref<HTMLElement | null>(null)
const backLayerRef = ref<HTMLElement | null>(null)
const midLayerRef = ref<HTMLElement | null>(null)
const mainLayerRef = ref<HTMLElement | null>(null)
const floatingHostRef = ref<HTMLElement | null>(null)
const glareLayerRef = ref<HTMLElement | null>(null)
const layerElMap = new Map<string, HTMLElement>()

function setLayerRef(key: string, el: Element | ComponentPublicInstance | null) {
  if (el instanceof HTMLElement) {
    layerElMap.set(key, el)
  } else {
    layerElMap.delete(key)
  }
}

let rafId: number | null = null
let motionQuery: MediaQueryList | null = null
let reducedMotion = false

const target = { x: 0, y: 0, active: 0 }
const current = { x: 0, y: 0, active: 0 }

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}

function applyTransforms() {
  const { x, y, active } = current
  const boost = 1 + active * 0.35
  const rotY = x * 7 * boost
  const rotX = -y * 7 * boost

  if (backLayerRef.value) {
    backLayerRef.value.style.transform = `perspective(900px) rotateX(${(rotX * 0.55).toFixed(2)}deg) rotateY(${(rotY * 0.55).toFixed(2)}deg) translate3d(${(-x * 14 * boost).toFixed(2)}px, ${(-y * 14 * boost).toFixed(2)}px, 0)`
  }
  if (midLayerRef.value) {
    midLayerRef.value.style.transform = `perspective(900px) rotateX(${(rotX * 0.8).toFixed(2)}deg) rotateY(${(rotY * 0.8).toFixed(2)}deg) translate3d(${(-x * 6 * boost).toFixed(2)}px, ${(-y * 6 * boost).toFixed(2)}px, 0)`
  }
  if (mainLayerRef.value) {
    mainLayerRef.value.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(${(x * 6 * boost).toFixed(2)}px, ${(y * 6 * boost).toFixed(2)}px, 0)`
  }
  if (floatingHostRef.value) {
    floatingHostRef.value.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(${(x * 6 * boost).toFixed(2)}px, ${(y * 6 * boost).toFixed(2)}px, 0)`
  }

  for (const layer of effectiveLayers.value) {
    const el = layerElMap.get(layer.key)
    if (!el) continue
    const tx = x * layer.depth * 14 * boost
    const ty = y * layer.depth * 14 * boost
    const scale = 1 + active * (layer.overflow ? 0.02 : 0.015)
    el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`
  }

  if (glareLayerRef.value) {
    glareLayerRef.value.style.opacity = (active * 0.45).toFixed(3)
    glareLayerRef.value.style.transform = `translate3d(${(x * 46).toFixed(2)}px, ${(y * 46).toFixed(2)}px, 0)`
  }
}

function resetTransforms() {
  target.x = 0
  target.y = 0
  target.active = 0
  current.x = 0
  current.y = 0
  current.active = 0
  for (const el of [
    backLayerRef.value,
    midLayerRef.value,
    mainLayerRef.value,
    floatingHostRef.value,
    glareLayerRef.value,
    ...layerElMap.values()
  ]) {
    if (el) el.style.transform = ''
  }
  if (glareLayerRef.value) glareLayerRef.value.style.opacity = '0'
}

function tick() {
  const ease = 0.11
  current.x += (target.x - current.x) * ease
  current.y += (target.y - current.y) * ease
  current.active += (target.active - current.active) * 0.12

  applyTransforms()

  const settled =
    Math.abs(target.x - current.x) < 0.001 &&
    Math.abs(target.y - current.y) < 0.001 &&
    Math.abs(target.active - current.active) < 0.002

  if (settled) {
    current.x = target.x
    current.y = target.y
    current.active = target.active
    applyTransforms()
    rafId = null
    return
  }

  rafId = requestAnimationFrame(tick)
}

function scheduleTick() {
  if (reducedMotion || rafId !== null) return
  rafId = requestAnimationFrame(tick)
}

function updateFromPointer(event: PointerEvent, forceInside = false) {
  if (reducedMotion || event.pointerType === 'touch' || !rootRef.value) return
  const rect = rootRef.value.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return

  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const inside =
    forceInside ||
    (event.clientX >= rect.left - 24 &&
      event.clientX <= rect.right + 24 &&
      event.clientY >= rect.top - 24 &&
      event.clientY <= rect.bottom + 24)

  const rangeX = inside ? rect.width * 0.6 : Math.max(window.innerWidth * 0.45, 420)
  const rangeY = inside ? rect.height * 0.6 : Math.max(window.innerHeight * 0.45, 360)

  target.x = clamp((event.clientX - cx) / rangeX, -1, 1)
  target.y = clamp((event.clientY - cy) / rangeY, -1, 1)
  target.active = inside ? 1 : 0
  scheduleTick()
}

function onWindowPointerMove(event: PointerEvent) {
  if (props.scope !== 'window') return
  updateFromPointer(event)
}

function onSelfPointerMove(event: PointerEvent) {
  if (props.scope !== 'self') return
  updateFromPointer(event, true)
}

function onPointerReset() {
  if (reducedMotion) return
  target.x = 0
  target.y = 0
  target.active = 0
  scheduleTick()
}

function onMotionChange(event: MediaQueryListEvent) {
  reducedMotion = event.matches
  if (reducedMotion) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    resetTransforms()
  }
}

watch(effectiveLayers, () => {
  nextTick(() => {
    if (!reducedMotion) applyTransforms()
  })
})

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)
  if (props.scope === 'window') {
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onPointerReset)
    window.addEventListener('blur', onPointerReset)
  }
})

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId)
  motionQuery?.removeEventListener('change', onMotionChange)
  window.removeEventListener('pointermove', onWindowPointerMove)
  document.documentElement.removeEventListener('pointerleave', onPointerReset)
  window.removeEventListener('blur', onPointerReset)
})
</script>

<template>
  <div
    ref="rootRef"
    class="relative z-30 w-full max-w-72 md:max-w-80 aspect-square mx-auto md:mx-0 select-none"
    @pointermove="onSelfPointerMove"
    @pointerleave="scope === 'self' ? onPointerReset() : undefined"
  >
    <div
      ref="backLayerRef"
      aria-hidden="true"
      class="pointer-events-none absolute -inset-2 translate-x-4 translate-y-4 rounded-3xl border border-dashed border-neutral-300/90 dark:border-neutral-700/80 bg-neutral-100/60 dark:bg-neutral-900/40 text-neutral-400/70 dark:text-neutral-600/70 will-change-transform"
    >
      <div
        class="h-full w-full rounded-3xl"
        style="
          background-image: radial-gradient(currentColor 1px, transparent 1px);
          background-size: 14px 14px;
        "
      />
    </div>

    <div
      ref="midLayerRef"
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 -translate-x-2.5 -translate-y-2.5 rounded-3xl border border-dashed border-neutral-400/75 dark:border-neutral-600/75 bg-white/55 dark:bg-neutral-950/45 backdrop-blur-[2px] will-change-transform"
    />

    <div
      ref="mainLayerRef"
      class="relative z-20 h-full w-full overflow-hidden rounded-3xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 shadow-[0_14px_34px_-18px_rgba(0,0,0,0.22)] dark:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.65)] will-change-transform"
    >
      <template v-if="effectiveLayers.length">
        <div
          v-for="layer in clippedLayers"
          :key="layer.key"
          :ref="(el) => setLayerRef(layer.key, el)"
          class="absolute inset-0 h-full w-full will-change-transform"
        >
          <img
            :src="layer.url"
            :alt="alt"
            decoding="async"
            draggable="false"
            class="h-full w-full"
            :class="layer.isBase ? 'scale-[1.1] object-cover' : 'object-contain'"
          />
        </div>
      </template>

      <div
        v-else
        class="flex h-full w-full flex-col items-center justify-center gap-3 bg-neutral-50/70 dark:bg-neutral-900/50 text-neutral-400 dark:text-neutral-600"
      >
        <Icon name="ri:user-smile-line" class="size-16" />
        <span class="text-xs tracking-wider">可在后台设置图片</span>
      </div>

      <div
        ref="glareLayerRef"
        aria-hidden="true"
        class="pointer-events-none absolute -inset-12 opacity-0 will-change-transform"
        style="
          background: radial-gradient(
            circle at center,
            rgba(255, 255, 255, 0.26) 0%,
            rgba(255, 255, 255, 0) 62%
          );
        "
      />
    </div>

    <div
      v-if="floatingLayers.length"
      ref="floatingHostRef"
      class="pointer-events-none absolute inset-0 z-30 will-change-transform"
    >
      <div
        v-for="layer in floatingLayers"
        :key="layer.key"
        :ref="(el) => setLayerRef(layer.key, el)"
        class="absolute inset-0 h-full w-full will-change-transform"
      >
        <img
          :src="layer.url"
          :alt="alt"
          decoding="async"
          draggable="false"
          class="h-full w-full object-contain"
        />
      </div>
    </div>
  </div>
</template>
