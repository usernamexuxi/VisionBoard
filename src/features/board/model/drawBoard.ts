import { HANDLES, handlePosition } from './geometry.ts'
import { WALLPAPER } from './device.ts'
import { BOARD } from './types.ts'
import type { Photo, PhotoImages, Slot } from './types.ts'

const BOARD_COLOR = '#ffffff'
/** 시계 위치를 잴 때 기준으로 삼은 화면 높이 */
const CLOCK_REFERENCE_HEIGHT = 812
const SLOT_COLOR = '#d6e4ff'
const SLOT_PLUS_COLOR = '#1f5eff'
const SLOT_PLUS_SIZE = 9
const HANDLE_FILL = '#ffffff'
const HANDLE_LINE = '#1f5eff'

/** 틀에 꽉 차도록 가운데를 기준으로 잘라 그린다. 틀 모양을 바꿔도 사진이 찌그러지지 않는다. */
function drawPhoto(ctx: CanvasRenderingContext2D, photo: Photo, image: HTMLImageElement) {
  const { naturalWidth, naturalHeight } = image
  const scale = Math.max(photo.width / naturalWidth, photo.height / naturalHeight)
  const cropWidth = photo.width / scale
  const cropHeight = photo.height / scale
  ctx.save()
  ctx.translate(photo.x, photo.y)
  ctx.rotate(photo.rotation)
  ctx.drawImage(
    image,
    (naturalWidth - cropWidth) / 2, (naturalHeight - cropHeight) / 2, cropWidth, cropHeight,
    -photo.width / 2, -photo.height / 2, photo.width, photo.height,
  )
  ctx.restore()
}

function drawEmptySlot(ctx: CanvasRenderingContext2D, { x, y, width, height }: Slot) {
  ctx.fillStyle = SLOT_COLOR
  ctx.fillRect(x - width / 2, y - height / 2, width, height)
  ctx.strokeStyle = SLOT_PLUS_COLOR
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x - SLOT_PLUS_SIZE, y)
  ctx.lineTo(x + SLOT_PLUS_SIZE, y)
  ctx.moveTo(x, y - SLOT_PLUS_SIZE)
  ctx.lineTo(x, y + SLOT_PLUS_SIZE)
  ctx.stroke()
}

interface Scene {
  photos: readonly Photo[]
  images: PhotoImages
  /** 편집 화면에만 넘긴다. 저장 이미지에는 빈칸 표시가 나오면 안 된다. */
  emptySlots?: readonly Slot[]
}

/** 편집 화면과 저장 이미지가 같은 함수를 쓴다. 보이는 그대로 저장되게 하기 위해서다. */
export function drawBoard(
  ctx: CanvasRenderingContext2D, scale: number, { photos, images, emptySlots = [] }: Scene,
) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = BOARD_COLOR
  ctx.fillRect(0, 0, BOARD.width, BOARD.height)
  for (const slot of emptySlots) drawEmptySlot(ctx, slot)
  for (const photo of photos) {
    const image = images.get(photo.id)
    if (image) drawPhoto(ctx, photo, image)
  }
}

/** pixel: 화면 1px 에 해당하는 보드 길이. 보드가 작게 보여도 손잡이 크기는 일정하게 유지한다. */
export function drawSelection(ctx: CanvasRenderingContext2D, photo: Photo, pixel: number) {
  ctx.save()
  ctx.strokeStyle = HANDLE_LINE
  ctx.fillStyle = HANDLE_FILL
  ctx.lineWidth = 2 * pixel
  ctx.save()
  ctx.translate(photo.x, photo.y)
  ctx.rotate(photo.rotation)
  ctx.strokeRect(-photo.width / 2, -photo.height / 2, photo.width, photo.height)
  ctx.restore()
  for (const handle of HANDLES) {
    const isCorner = handle.hx !== 0 && handle.hy !== 0
    const { x, y } = handlePosition(photo, handle)
    ctx.beginPath()
    ctx.arc(x, y, (isCorner ? 6 : 4) * pixel, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

/** 잠금화면 시계의 대략적인 자리. 저장 이미지에는 그리지 않는다. */
export function drawClock(ctx: CanvasRenderingContext2D) {
  const ratio = BOARD.height / CLOCK_REFERENCE_HEIGHT
  ctx.save()
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.shadowColor = 'rgba(0,0,0,0.55)'
  ctx.shadowBlur = 16
  ctx.font = '500 20px system-ui, sans-serif'
  ctx.fillText('1월 1일 금요일', BOARD.width / 2, 98 * ratio)
  ctx.font = '600 88px system-ui, sans-serif'
  ctx.fillText('9:41', BOARD.width / 2, 180 * ratio)
  ctx.restore()
}

export async function exportPng(photos: readonly Photo[], images: PhotoImages): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = WALLPAPER.width
  canvas.height = WALLPAPER.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('캔버스를 만들지 못했습니다')
  drawBoard(ctx, WALLPAPER.width / BOARD.width, { photos, images })
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('PNG 변환에 실패했습니다')
  return blob
}
