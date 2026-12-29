import type { WallpaperSize } from './types.ts'

interface Phone extends WallpaperSize {
  name: string
}

interface PhoneGroup {
  name: string
  phones: readonly Phone[]
}

export const DEFAULT_SIZE: WallpaperSize = { width: 1125, height: 2436 }

// 아이폰은 화면이 실제로 그리는 크기(논리 화면 × 배율)다. 미니는 이것이 물리 화소 1080×2340 보다 크다
export const PHONE_GROUPS: readonly PhoneGroup[] = [
  {
    name: '아이폰',
    phones: [
      { name: '13 미니 · 12 미니', ...DEFAULT_SIZE },
      { name: '12 · 13 · 14 · 16e · 17e', width: 1170, height: 2532 },
      { name: '14 Pro · 15 · 15 Pro · 16', width: 1179, height: 2556 },
      { name: '16 Pro · 17 · 17 Pro · 18 Pro', width: 1206, height: 2622 },
      { name: '에어', width: 1260, height: 2736 },
      { name: '12 · 13 Pro Max · 14 Plus', width: 1284, height: 2778 },
      { name: '14 · 15 Pro Max · 15 · 16 Plus', width: 1290, height: 2796 },
      { name: '16 · 17 · 18 Pro Max', width: 1320, height: 2868 },
      { name: '11 · XR', width: 828, height: 1792 },
      { name: 'SE 2 · 3세대', width: 750, height: 1334 },
    ],
  },
  {
    name: '갤럭시',
    phones: [
      { name: 'S22~S26 · A15 · A25', width: 1080, height: 2340 },
      { name: 'S24~S26 플러스 · 울트라', width: 1440, height: 3120 },
      { name: 'S22 · S23 울트라', width: 1440, height: 3088 },
      { name: 'Z 플립6', width: 1080, height: 2640 },
      { name: 'Z 플립7 · 폴드7 바깥', width: 1080, height: 2520 },
      { name: 'Z 폴드6 바깥', width: 968, height: 2376 },
      { name: 'Z 폴드6 안쪽', width: 1856, height: 2160 },
      { name: 'Z 폴드7 안쪽', width: 1968, height: 2184 },
    ],
  },
]

export const SIZE_LIMITS = { minWidth: 320, maxWidth: 2200, minHeight: 480, maxHeight: 4000 } as const

export function isValidSize({ width, height }: WallpaperSize): boolean {
  return (
    Number.isInteger(width) && Number.isInteger(height) && height >= width &&
    width >= SIZE_LIMITS.minWidth && width <= SIZE_LIMITS.maxWidth &&
    height >= SIZE_LIMITS.minHeight && height <= SIZE_LIMITS.maxHeight
  )
}

export const isSameSize = (a: WallpaperSize, b: WallpaperSize) => a.width === b.width && a.height === b.height

export interface ScreenInfo extends WallpaperSize {
  pixelRatio: number
  isTouch: boolean
}

/** 이보다 넓으면 태블릿이나 PC 로 본다. 펼친 폴더블까지는 폰이다. */
const MAX_PHONE_WIDTH = 720

/** 폰이면 그 화면의 픽셀 크기, 아니면 null */
export function sizeOfScreen(screen: ScreenInfo): WallpaperSize | null {
  // 안드로이드는 가로로 들고 열면 가로·세로가 바뀌어 온다
  const width = Math.min(screen.width, screen.height)
  const height = Math.max(screen.width, screen.height)
  if (!screen.isTouch || width > MAX_PHONE_WIDTH) return null
  const size = { width: Math.round(width * screen.pixelRatio), height: Math.round(height * screen.pixelRatio) }
  return isValidSize(size) ? size : null
}

export function sizeOfThisPhone(): WallpaperSize | null {
  return sizeOfScreen({
    width: window.screen.width,
    height: window.screen.height,
    pixelRatio: window.devicePixelRatio,
    isTouch: window.matchMedia('(pointer: coarse)').matches,
  })
}
