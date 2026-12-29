/** 보드 안의 모든 좌표 단위. 아이폰 13 미니의 논리 화면(375×812pt)과 1:1 이다. */
export const BOARD = { width: 375, height: 812 } as const

/** 논리 화면 × 3배율 = 1125×2436 으로 내보낸다. */
export const EXPORT_SCALE = 3

export const MAX_PHOTOS = 33

export const MIN_PHOTO_SIZE = 24
export const MAX_PHOTO_SIZE = 1600

export interface Point {
  x: number
  y: number
}

export interface Photo {
  id: string
  /** 원본 사진의 가로 ÷ 세로 */
  aspect: number
  /** 사진 중심 */
  x: number
  y: number
  width: number
  height: number
  /** 라디안 */
  rotation: number
}

export interface NewPhoto {
  id: string
  aspect: number
}

/** 손잡이가 붙은 변. 모서리는 둘 다 ±1, 변은 한쪽이 0 이다. */
export interface Handle {
  hx: -1 | 0 | 1
  hy: -1 | 0 | 1
}

export type PhotoImages = ReadonlyMap<string, HTMLImageElement>
