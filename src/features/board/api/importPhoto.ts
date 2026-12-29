import type { PhotoImage } from '../model/types.ts'

/** 사진 한 장을 화면 가득 키워도 흐려지지 않는 크기 */
const STORED_SIDE = 2048
/** 편집 화면에 띄우는 크기. 33장을 큰 사진으로 들고 있으면 메모리가 모자라 폰에서 페이지가 꺼질 수 있다. */
const PREVIEW_SIDE = 720
const JPEG_QUALITY = 0.9

export async function decodeImage(blob: Blob): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = URL.createObjectURL(blob)
  try {
    await image.decode()
  } catch (error) {
    URL.revokeObjectURL(image.src)
    throw error
  }
  return image
}

/** 주소를 떼어야 브라우저가 풀어 둔 픽셀을 바로 돌려받는다. */
export function releaseImage(image: HTMLImageElement) {
  URL.revokeObjectURL(image.src)
  image.removeAttribute('src')
}

async function resizeToJpeg(image: HTMLImageElement, maxSide: number): Promise<Blob> {
  const { naturalWidth, naturalHeight } = image
  const scale = Math.min(1, maxSide / Math.max(naturalWidth, naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(naturalHeight * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('캔버스를 만들지 못했습니다')
  // JPEG 에는 투명이 없어, 칠하지 않으면 투명한 부분이 검게 나온다
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))
  // iOS 는 캔버스 메모리를 늦게 돌려주므로 크기를 0으로 만들어 바로 비운다
  canvas.width = 0
  canvas.height = 0
  if (!blob) throw new Error('사진을 변환하지 못했습니다')
  return blob
}

export async function shrinkPhoto(file: File): Promise<Blob> {
  const original = await decodeImage(file)
  try {
    return await resizeToJpeg(original, STORED_SIDE)
  } finally {
    releaseImage(original)
  }
}

/** 미리보기는 편집하는 동안 계속 쓰므로 풀어 주지 않는다. */
export async function openPhoto(blob: Blob): Promise<PhotoImage> {
  const full = await decodeImage(blob)
  try {
    return { blob, preview: await decodeImage(await resizeToJpeg(full, PREVIEW_SIDE)) }
  } finally {
    releaseImage(full)
  }
}
