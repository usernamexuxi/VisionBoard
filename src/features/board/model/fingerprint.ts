const GRID = 32
const CHANNELS = 4
const ASPECT_TOLERANCE = 0.01

/** 같은 사진도 폰이 넘겨줄 때마다 다시 압축될 수 있어 약간의 차이는 허용한다. */
const MAX_AVERAGE_DIFFERENCE = 1.5
/** 연속 촬영한 사진은 전체 평균은 비슷해도 움직인 곳이 크게 다르다. 그런 사진은 다른 사진으로 남긴다. */
const MAX_SPOT_DIFFERENCE = 14

export interface Fingerprint {
  aspect: number
  pixels: Uint8ClampedArray
}

const cache = new WeakMap<HTMLImageElement, Fingerprint>()

export function fingerprintOf(image: HTMLImageElement): Fingerprint {
  const cached = cache.get(image)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = GRID
  canvas.height = GRID
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('캔버스를 만들지 못했습니다')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, GRID, GRID)
  const fingerprint = {
    aspect: image.naturalWidth / image.naturalHeight,
    pixels: ctx.getImageData(0, 0, GRID, GRID).data,
  }
  cache.set(image, fingerprint)
  return fingerprint
}

export function isSamePhoto(a: Fingerprint, b: Fingerprint): boolean {
  if (Math.abs(a.aspect / b.aspect - 1) > ASPECT_TOLERANCE) return false
  let total = 0
  for (let index = 0; index < a.pixels.length; index++) {
    // 불투명도는 항상 같으므로 색만 비교한다
    if (index % CHANNELS === CHANNELS - 1) continue
    const difference = Math.abs((a.pixels[index] ?? 0) - (b.pixels[index] ?? 0))
    if (difference > MAX_SPOT_DIFFERENCE) return false
    total += difference
  }
  return total / (GRID * GRID * (CHANNELS - 1)) <= MAX_AVERAGE_DIFFERENCE
}
