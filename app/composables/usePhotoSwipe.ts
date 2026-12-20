import 'photoswipe/style.css'
import type PhotoSwipeCore from 'photoswipe'

export interface PhotoSwipeSlide {
  src: string
  msrc?: string
  width: number
  height: number
  alt?: string
  element?: HTMLElement
}

function resolveImageDimensions(img: HTMLImageElement): Promise<{ width: number; height: number }> {
  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
    return Promise.resolve({ width: img.naturalWidth, height: img.naturalHeight })
  }
  return new Promise((resolve) => {
    const probe = new window.Image()
    probe.onload = () => {
      resolve({
        width: probe.naturalWidth || img.clientWidth || 1200,
        height: probe.naturalHeight || img.clientHeight || 800
      })
    }
    probe.onerror = () => {
      resolve({
        width: img.clientWidth || 1200,
        height: img.clientHeight || 800
      })
    }
    probe.src = img.currentSrc || img.src
  })
}

/**
 * 统一的 PhotoSwipe v5 图片灯箱预览：
 * - 自动收集容器内全部图片组成可左右切换的图集
 * - 保留缩略图展开/收起缩放动效、双指/滚轮缩放、拖拽关闭与键盘导航
 */
export function usePhotoSwipe() {
  let activeInstance: PhotoSwipeCore | null = null

  async function openFromContainer(container: HTMLElement, clickedImg: HTMLImageElement) {
    if (!import.meta.client) return

    const imgs = Array.from(container.querySelectorAll<HTMLImageElement>('img')).filter((img) => {
      const src = img.currentSrc || img.getAttribute('src') || ''
      return Boolean(src) && !img.dataset.pswpIgnore
    })

    if (!imgs.length) return

    const clickedIndex = Math.max(0, imgs.indexOf(clickedImg))

    const slides: PhotoSwipeSlide[] = await Promise.all(
      imgs.map(async (img) => {
        const src = img.currentSrc || img.src
        const { width, height } = await resolveImageDimensions(img)
        return {
          src,
          msrc: src,
          width,
          height,
          alt: img.alt || '',
          element: img
        }
      })
    )

    const { default: PhotoSwipe } = await import('photoswipe')

    activeInstance?.close()
    const pswp = new PhotoSwipe({
      dataSource: slides,
      index: clickedIndex,
      bgOpacity: 0.88,
      showHideAnimationType: 'zoom',
      paddingFn: () => ({ top: 36, bottom: 48, left: 24, right: 24 })
    })

    // 若图片带有 alt 说明，在底部展示极简图注
    pswp.on('uiRegister', () => {
      pswp.ui?.registerElement({
        name: 'custom-caption',
        order: 9,
        isButton: false,
        appendTo: 'root',
        html: '',
        onInit: (el, instance) => {
          el.className = 'pswp-custom-caption'
          instance.on('change', () => {
            const alt = instance.currSlide?.data?.alt || ''
            el.textContent = alt
            el.style.display = alt ? 'block' : 'none'
          })
        }
      })
    })

    pswp.on('destroy', () => {
      if (activeInstance === pswp) {
        activeInstance = null
      }
    })

    activeInstance = pswp
    pswp.init()
  }

  onBeforeUnmount(() => {
    activeInstance?.close()
    activeInstance = null
  })

  return {
    openFromContainer
  }
}
