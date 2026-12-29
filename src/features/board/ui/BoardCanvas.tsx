import { useEffect, useRef, useState } from 'react'
import type { Dispatch } from 'react'
import type { BoardAction, BoardState } from '../model/boardReducer.ts'
import { drawBoard, drawClock, drawSelection } from '../model/drawBoard.ts'
import { BOARD } from '../model/types.ts'
import { emptySlots } from '../model/templates.ts'
import type { PhotoImages, Point } from '../model/types.ts'
import { useBoardGestures } from '../model/useBoardGestures.ts'
import styles from './Board.module.css'

interface Props {
  state: BoardState
  dispatch: Dispatch<BoardAction>
  images: PhotoImages
  isClockVisible: boolean
  onTapBackground: (point: Point) => void
}

export function BoardCanvas({ state, dispatch, images, isClockVisible, onTapBackground }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)
  const gestures = useBoardGestures(state, dispatch, onTapBackground)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const observer = new ResizeObserver(() => setWidth(canvas.clientWidth))
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || width === 0) return
    const frame = requestAnimationFrame(() => {
      const scale = (width * devicePixelRatio) / BOARD.width
      const pixelWidth = Math.round(BOARD.width * scale)
      if (canvas.width !== pixelWidth) {
        canvas.width = pixelWidth
        canvas.height = Math.round(BOARD.height * scale)
      }
      drawBoard(ctx, scale, {
        photos: state.photos,
        images,
        emptySlots: emptySlots(state.templateId, state.photos),
      })
      if (isClockVisible) drawClock(ctx)
      const selected = state.photos.find((photo) => photo.id === state.selectedId)
      if (selected) drawSelection(ctx, selected, BOARD.width / width)
    })
    return () => cancelAnimationFrame(frame)
  }, [state.photos, state.templateId, state.selectedId, images, isClockVisible, width])

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      role="img"
      aria-label={`비전보드, 사진 ${state.photos.length}장`}
      {...gestures}
    />
  )
}
