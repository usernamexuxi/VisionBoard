import { decodeImage, releaseImage } from '../api/importPhoto.ts'
import { drawBackground, drawPhoto } from './drawBoard.ts'
import { BOARD_WIDTH } from './types.ts'
import type { BoardContent, PhotoImages } from './types.ts'

export async function exportPng({ photos, size }: BoardContent, images: PhotoImages): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('캔버스를 만들지 못했습니다')
  drawBackground(ctx, size.width / BOARD_WIDTH, size)
  // 큰 사진을 한꺼번에 풀면 폰 메모리가 모자라므로 한 장씩 풀고 바로 비운다
  for (const photo of photos) {
    const source = images.get(photo.id)
    if (!source) continue
    const full = await decodeImage(source.blob)
    drawPhoto(ctx, photo, full)
    releaseImage(full)
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  canvas.width = 0
  canvas.height = 0
  if (!blob) throw new Error('PNG 변환에 실패했습니다')
  return blob
}
