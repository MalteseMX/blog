import type { MediaItem } from '~~/shared/types/blog'

export function useUpload() {
  const uploading = ref(false)
  const uploadError = ref('')

  async function uploadFile(file: File): Promise<MediaItem | null> {
    uploading.value = true
    uploadError.value = ''
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await $fetch<{ media: MediaItem }>('/api/admin/media/upload', {
        method: 'POST',
        body: formData
      })
      return res.media
    } catch (err: any) {
      uploadError.value = err?.data?.statusMessage || err?.message || '上传失败'
      return null
    } finally {
      uploading.value = false
    }
  }

  return {
    uploading,
    uploadError,
    uploadFile
  }
}
