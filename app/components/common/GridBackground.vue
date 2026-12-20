<template>
  <div
    class="pointer-events-none absolute top-0 left-0 right-0 -z-10 h-[260px] sm:h-[340px] md:h-[420px] xl:h-[528px] overflow-hidden select-none"
  >
    <!-- 左半区：虚线网格 + 向右下淡出 -->
    <div class="absolute top-0 left-0 w-1/2 h-full">
      <svg
        class="w-full h-full text-neutral-300 dark:text-neutral-700"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="dashed-grid-l" width="72" height="72" patternUnits="userSpaceOnUse">
            <path
              d="M 72 0 L 0 0 0 72"
              fill="none"
              stroke="currentColor"
              stroke-width="1"
              stroke-dasharray="4 4"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dashed-grid-l)" />
      </svg>
      <div
        class="absolute inset-0 bg-gradient-to-tl from-white dark:from-neutral-950 from-45% via-white/40 dark:via-neutral-950/40 via-80% to-transparent"
      />
      <div
        class="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white dark:from-neutral-950 to-transparent"
      />
    </div>

    <!-- 右半区：虚线网格 + 向左下淡出 -->
    <div class="absolute top-0 right-0 w-1/2 h-full">
      <svg
        class="w-full h-full text-neutral-300 dark:text-neutral-700"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="dashed-grid-r" width="72" height="72" patternUnits="userSpaceOnUse">
            <path
              d="M 72 0 L 0 0 0 72"
              fill="none"
              stroke="currentColor"
              stroke-width="1"
              stroke-dasharray="4 4"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dashed-grid-r)" />
      </svg>
      <div
        class="absolute inset-0 bg-gradient-to-tr from-white dark:from-neutral-950 from-45% via-white/40 dark:via-neutral-950/40 via-80% to-transparent"
      />
      <div
        class="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white dark:from-neutral-950 to-transparent"
      />
    </div>
  </div>
</template>
