/** 보드 안의 모든 좌표 단위. 너비는 어느 폰이든 375 이고, 높이만 폰 화면 비율을 따른다. */
export const BOARD_WIDTH = 375

/** 저장할 배경화면의 픽셀 크기 */
export interface WallpaperSize {
  width: number
  height: number
}

export const boardHeightOf = ({ width, height }: WallpaperSize) => (BOARD_WIDTH * height) / width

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
  /** 템플릿에서 차지한 칸 번호. 자유롭게 놓은 사진에는 없다. */
  slot?: number
}

/** 템플릿의 칸 하나. x, y 는 중심이다. */
export interface Slot {
  x: number
  y: number
  width: number
  height: number
}

export interface BoardContent {
  /** 뒤에서 앞 순서 */
  photos: readonly Photo[]
  templateId: string | null
  size: WallpaperSize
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

export interface PhotoImage {
  /** 저장할 때 쓰는 큰 사진 */
  blob: Blob
  /** 편집 화면에 그리는 작은 사진 */
  preview: HTMLImageElement
}

export type PhotoImages = ReadonlyMap<string, PhotoImage>
