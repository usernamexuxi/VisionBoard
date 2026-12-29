import { useLayoutEffect, useRef } from 'react'
import type { Dispatch, PointerEvent } from 'react'
import type { BoardAction, BoardState } from './boardReducer.ts'
import {
  containsPoint, handleAt, middle, movePhoto, pinchPhoto, resizePhoto, topPhotoAt,
} from './geometry.ts'
import type { PointPair } from './geometry.ts'
import { BOARD_WIDTH, boardHeightOf } from './types.ts'
import type { Photo, Point } from './types.ts'

const HANDLE_REACH_PX = 22
const TAP_SLOP_PX = 4

interface Gesture {
  target: Photo | undefined
  /** 시작 시점의 사진에서 매번 새로 계산해 오차가 쌓이지 않게 한다 */
  transform: (start: Photo, points: readonly Point[]) => Photo
  origin: Point
  hasMoved: boolean
  tapped: Photo | undefined
}

export function useBoardGestures(
  state: BoardState, dispatch: Dispatch<BoardAction>, onTapBackground: (point: Point) => void,
) {
  const latest = useRef(state)
  const pointers = useRef(new Map<number, Point>())
  const gesture = useRef<Gesture | null>(null)
  const selectedBefore = useRef<string | null>(null)
  useLayoutEffect(() => {
    latest.current = state
  }, [state])

  const locate = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const pixel = BOARD_WIDTH / box.width
    return { point: { x: (event.clientX - box.left) * pixel, y: (event.clientY - box.top) * pixel }, pixel }
  }
  const find = (id: string | null) => latest.current.photos.find((photo) => photo.id === id)

  function startDrag(point: Point, pixel: number, hasMoved = false) {
    const selected = find(latest.current.selectedId)
    const tapped = topPhotoAt(latest.current.photos, point)
    const handle = selected && handleAt(selected, point, HANDLE_REACH_PX * pixel)
    // 다른 사진에 가려져 있어도 고른 사진을 먼저 잡는다
    const target = selected && (handle || containsPoint(selected, point)) ? selected : tapped
    gesture.current = {
      target, origin: point, hasMoved, tapped: handle ? target : tapped,
      transform: (start, [to = point]) =>
        handle ? resizePhoto(start, handle, point, to) : movePhoto(start, point, to, boardHeightOf(latest.current.size)),
    }
    if (target && target.id !== selected?.id) dispatch({ type: 'select', id: target.id })
  }

  function startPinch(from: PointPair) {
    // 작은 사진은 두 손가락이 사진 밖에 닿으므로, 원래 고른 사진이 손가락 사이에 있으면 그것을 조절한다
    const before = find(selectedBefore.current)
    const target = before && containsPoint(before, middle(from)) ? before : find(latest.current.selectedId)
    if (target) dispatch({ type: 'select', id: target.id })
    gesture.current = {
      target, origin: from[0], hasMoved: gesture.current?.hasMoved ?? false, tapped: target,
      transform: (start, [a = from[0], b = from[1]]) => pinchPhoto(start, from, [a, b], boardHeightOf(latest.current.size)),
    }
  }

  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (pointers.current.size >= 2) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const { point, pixel } = locate(event)
    pointers.current.set(event.pointerId, point)
    const [first, second] = [...pointers.current.values()]
    if (first && second) return startPinch([first, second])
    selectedBefore.current = latest.current.selectedId
    startDrag(point, pixel)
  }

  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const current = gesture.current
    if (!current || !pointers.current.has(event.pointerId)) return
    const { point, pixel } = locate(event)
    pointers.current.set(event.pointerId, point)
    if (!current.hasMoved) {
      const distance = Math.hypot(point.x - current.origin.x, point.y - current.origin.y)
      if (pointers.current.size === 1 && distance < TAP_SLOP_PX * pixel) return
      current.hasMoved = true
      if (current.target) dispatch({ type: 'beginChange' })
    }
    if (!current.target) return
    dispatch({ type: 'change', photo: current.transform(current.target, [...pointers.current.values()]) })
  }

  function onPointerEnd(event: PointerEvent<HTMLCanvasElement>) {
    if (!pointers.current.delete(event.pointerId)) return
    const [remaining] = pointers.current.values()
    if (remaining) return startDrag(remaining, locate(event).pixel, gesture.current?.hasMoved)
    const ended = gesture.current
    gesture.current = null
    if (!ended || ended.hasMoved) return
    dispatch({ type: 'select', id: ended.tapped?.id ?? null })
    if (!ended.tapped && event.type === 'pointerup') onTapBackground(ended.origin)
  }

  return { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd }
}
