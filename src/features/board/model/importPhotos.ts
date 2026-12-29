import { openPhoto, releaseImage, shrinkPhoto } from '../api/importPhoto.ts'
import { fingerprintOf, isSamePhoto } from './fingerprint.ts'
import { MAX_PHOTOS } from './types.ts'
import type { PhotoImage } from './types.ts'

export interface ImportedPhoto {
  id: string
  image: PhotoImage
}

export interface ImportResult {
  added: ImportedPhoto[]
  duplicates: number
  overflow: number
  failed: number
}

interface ImportOptions {
  /** 지금 보드에 있는 사진. 뺀 사진은 다시 넣을 수 있어야 하므로 포함하지 않는다. */
  existing: readonly PhotoImage[]
  store: (id: string, blob: Blob) => Promise<void>
  onProgress: (done: number) => void
}

// crypto.randomUUID 는 HTTPS 전용이라 같은 와이파이의 http 주소에서는 쓸 수 없다
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

export async function importPhotos(
  files: readonly File[], { existing, store, onProgress }: ImportOptions,
): Promise<ImportResult> {
  const result: ImportResult = { added: [], duplicates: 0, overflow: 0, failed: 0 }
  const known = existing.map(({ preview }) => fingerprintOf(preview))
  // 한꺼번에 풀면 메모리가 치솟으므로 한 장씩 처리한다
  for (const [index, file] of files.entries()) {
    if (known.length >= MAX_PHOTOS) {
      result.overflow = files.length - index
      break
    }
    onProgress(index)
    try {
      const blob = await shrinkPhoto(file)
      const image = await openPhoto(blob)
      const fingerprint = fingerprintOf(image.preview)
      if (known.some((other) => isSamePhoto(other, fingerprint))) {
        releaseImage(image.preview)
        result.duplicates++
        continue
      }
      known.push(fingerprint)
      const id = newId()
      result.added.push({ id, image })
      await store(id, blob)
    } catch (error) {
      console.error('사진을 읽지 못함', error)
      result.failed++
    }
  }
  return result
}

export function describeSkipped({ duplicates, overflow, failed }: ImportResult): string[] {
  return [
    duplicates > 0 ? `이미 있는 사진 ${duplicates}장은 넣지 않았어요.` : '',
    overflow > 0 ? `최대 ${MAX_PHOTOS}장까지라 ${overflow}장은 넣지 않았어요.` : '',
    failed > 0 ? `${failed}장은 읽을 수 없는 사진이라 빼고 넣었어요.` : '',
  ].filter((message) => message !== '')
}
