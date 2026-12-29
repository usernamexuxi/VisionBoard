import { BOARD_WIDTH, MAX_PHOTO_SIZE, MIN_PHOTO_SIZE } from './types.ts'
import type { Handle, Photo, Point, Slot } from './types.ts'

const SNAP_ANGLE = (5 * Math.PI) / 180

export const HANDLES: readonly Handle[] = [
  { hx: -1, hy: -1 }, { hx: 1, hy: -1 }, { hx: 1, hy: 1 }, { hx: -1, hy: 1 },
  { hx: 0, hy: -1 }, { hx: 1, hy: 0 }, { hx: 0, hy: 1 }, { hx: -1, hy: 0 },
]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function rotate(point: Point, angle: number): Point {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos }
}

function toLocal(photo: Photo, point: Point): Point {
  return rotate({ x: point.x - photo.x, y: point.y - photo.y }, -photo.rotation)
}

export function handlePosition(photo: Photo, { hx, hy }: Handle): Point {
  const offset = rotate({ x: (hx * photo.width) / 2, y: (hy * photo.height) / 2 }, photo.rotation)
  return { x: photo.x + offset.x, y: photo.y + offset.y }
}

export function containsPoint(photo: Photo, point: Point): boolean {
  const local = toLocal(photo, point)
  return Math.abs(local.x) <= photo.width / 2 && Math.abs(local.y) <= photo.height / 2
}

export function containsFrame(frame: Slot, point: Point): boolean {
  return Math.abs(point.x - frame.x) <= frame.width / 2 && Math.abs(point.y - frame.y) <= frame.height / 2
}

export function topPhotoAt(photos: readonly Photo[], point: Point): Photo | undefined {
  return photos.findLast((photo) => containsPoint(photo, point))
}

export function handleAt(photo: Photo, point: Point, reach: number): Handle | undefined {
  // 작은 사진은 손잡이 범위가 사진 전체를 덮어 옮길 수 없게 되므로, 가운데 절반은 항상 이동용으로 남긴다
  const local = toLocal(photo, point)
  if (Math.abs(local.x) < photo.width / 4 && Math.abs(local.y) < photo.height / 4) return undefined
  let nearest: Handle | undefined
  let nearestDistance = reach
  for (const handle of HANDLES) {
    const position = handlePosition(photo, handle)
    const distance = Math.hypot(position.x - point.x, position.y - point.y)
    if (distance < nearestDistance) {
      nearest = handle
      nearestDistance = distance
    }
  }
  return nearest
}

/** 중심이 보드 밖으로 나가면 다시 잡을 수 없으므로 중심은 항상 보드 안에 둔다. */
function keepReachable(photo: Photo, boardHeight: number): Photo {
  return { ...photo, x: clamp(photo.x, 0, BOARD_WIDTH), y: clamp(photo.y, 0, boardHeight) }
}

export function movePhoto(start: Photo, from: Point, to: Point, boardHeight: number): Photo {
  return keepReachable({ ...start, x: start.x + to.x - from.x, y: start.y + to.y - from.y }, boardHeight)
}

function limitScale(photo: Photo, scale: number): number {
  const min = MIN_PHOTO_SIZE / Math.min(photo.width, photo.height)
  const max = MAX_PHOTO_SIZE / Math.max(photo.width, photo.height)
  return clamp(scale, min, max)
}

/** 모서리는 비율을 지키며, 변은 한 방향만 늘린다. 반대쪽 모서리·변은 제자리에 남는다. */
export function resizePhoto(start: Photo, handle: Handle, from: Point, to: Point): Photo {
  const drag = rotate({ x: to.x - from.x, y: to.y - from.y }, -start.rotation)
  let width = start.width + drag.x * handle.hx
  let height = start.height + drag.y * handle.hy
  if (handle.hx !== 0 && handle.hy !== 0) {
    const diagonalSquared = start.width ** 2 + start.height ** 2
    const scale = limitScale(start, (width * start.width + height * start.height) / diagonalSquared)
    width = start.width * scale
    height = start.height * scale
  } else {
    width = clamp(width, MIN_PHOTO_SIZE, MAX_PHOTO_SIZE)
    height = clamp(height, MIN_PHOTO_SIZE, MAX_PHOTO_SIZE)
  }
  const shift = rotate(
    { x: (handle.hx * (width - start.width)) / 2, y: (handle.hy * (height - start.height)) / 2 },
    start.rotation,
  )
  return { ...start, width, height, x: start.x + shift.x, y: start.y + shift.y }
}

export type PointPair = readonly [Point, Point]

export const middle = ([a, b]: PointPair): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

function snapAngle(angle: number): number {
  const quarter = Math.PI / 2
  const nearest = Math.round(angle / quarter) * quarter
  return Math.abs(angle - nearest) < SNAP_ANGLE ? nearest : angle
}

/** 두 손가락 사이의 간격·각도·중점 변화를 크기·회전·위치로 옮긴다. */
export function pinchPhoto(start: Photo, from: PointPair, to: PointPair, boardHeight: number): Photo {
  const vector = ([a, b]: PointPair) => ({ x: b.x - a.x, y: b.y - a.y })
  const before = vector(from)
  const after = vector(to)
  const spread = Math.hypot(before.x, before.y)
  if (spread === 0) return start
  const scale = limitScale(start, Math.hypot(after.x, after.y) / spread)
  const turned = start.rotation + Math.atan2(after.y, after.x) - Math.atan2(before.y, before.x)
  const rotation = snapAngle(turned)
  const pivot = middle(from)
  const offset = rotate({ x: start.x - pivot.x, y: start.y - pivot.y }, rotation - start.rotation)
  const target = middle(to)
  return keepReachable({
    ...start,
    width: start.width * scale,
    height: start.height * scale,
    rotation,
    x: target.x + offset.x * scale,
    y: target.y + offset.y * scale,
  }, boardHeight)
}
