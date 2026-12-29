import { useEffect, useRef, useState } from 'react'
import type { Dispatch } from 'react'
import type { BoardAction, BoardState } from '../model/boardReducer.ts'
import { drawBoard, drawClock, drawSelection } from '../model/drawBoard.ts'
import { BOARD_WIDTH } from '../model/types.ts'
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
      const { photos, selectedId, size } = state
      const pixelWidth = Math.round(width * devicePixelRatio)
      const pixelHeight = Math.round((pixelWidth * size.height) / size.width)
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
      }
      drawBoard(ctx, pixelWidth / BOARD_WIDTH, { photos, images, size, emptySlots: emptySlots(state) })
      if (isClockVisible) drawClock(ctx, size)
      const selected = photos.find((photo) => photo.id === selectedId)
      if (selected) drawSelection(ctx, selected, BOARD_WIDTH / width)
    })
    return () => cancelAnimationFrame(frame)
  }, [state, images, isClockVisible, width])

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
