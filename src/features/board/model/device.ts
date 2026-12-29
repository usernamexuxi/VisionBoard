export interface ScreenInfo {
  width: number
  height: number
  pixelRatio: number
  isTouch: boolean
}

export interface WallpaperSize {
  width: number
  height: number
}

/** 이보다 넓으면 태블릿이나 PC 로 본다. 펼친 폴더블까지는 폰이다. */
const MAX_PHONE_WIDTH = 720

/** PC 에서 열었을 때 쓰는 크기. 요즘 폰에 가장 흔한 19.5:9 비율이다. */
const DEFAULT_WALLPAPER: WallpaperSize = { width: 1170, height: 2532 }

/** 폰이면 그 폰 화면과 같은 픽셀 크기를 돌려준다. 기종 목록을 두지 않아 새 기종도 그대로 맞는다. */
export function wallpaperFor(screen: ScreenInfo | undefined): WallpaperSize {
  if (!screen?.isTouch) return DEFAULT_WALLPAPER
  // 안드로이드는 가로로 들고 열면 가로·세로가 바뀌어 온다
  const width = Math.min(screen.width, screen.height)
  const height = Math.max(screen.width, screen.height)
  if (width === 0 || width > MAX_PHONE_WIDTH) return DEFAULT_WALLPAPER
  return {
    width: Math.round(width * screen.pixelRatio),
    height: Math.round(height * screen.pixelRatio),
  }
}

function currentScreen(): ScreenInfo | undefined {
  if (typeof window === 'undefined') return undefined
  return {
    width: window.screen.width,
    height: window.screen.height,
    pixelRatio: window.devicePixelRatio,
    isTouch: window.matchMedia('(pointer: coarse)').matches,
  }
}

export const WALLPAPER = wallpaperFor(currentScreen())
