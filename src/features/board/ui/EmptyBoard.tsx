import { fillBoard } from '../model/arrange.ts'
import { BOARD_WIDTH, MAX_PHOTOS, boardHeightOf } from '../model/types.ts'
import type { WallpaperSize } from '../model/types.ts'
import styles from './Board.module.css'
import { PhotoPicker } from './PhotoPicker.tsx'

const SAMPLE_ASPECTS = [0.75, 1.33, 1, 0.75, 0.75, 1.33, 1.5, 0.8, 1, 0.75, 1.33, 0.75, 1]
const samples = SAMPLE_ASPECTS.map((aspect, index) => ({ id: `sample-${index}`, aspect }))

interface Props {
  size: WallpaperSize
  onPick: (files: readonly File[]) => void
  onOpenTemplates: () => void
  disabled: boolean
}

export function EmptyBoard({ size, onPick, onOpenTemplates, disabled }: Props) {
  const boardHeight = boardHeightOf(size)
  return (
    <div className={styles.empty}>
      <svg className={styles.ghosts} viewBox={`0 0 ${BOARD_WIDTH} ${boardHeight}`} aria-hidden="true">
        {fillBoard(samples, boardHeight).map(({ id, x, y, width, height }) => (
          <rect key={id} x={x - width / 2} y={y - height / 2} width={width} height={height} />
        ))}
      </svg>
      <div className={styles.emptyMessage}>
        <p>이루고 싶은 것들을<br />사진으로 채워 보세요</p>
        <PhotoPicker onPick={onPick} disabled={disabled}>사진 고르기</PhotoPicker>
        <button type="button" onClick={onOpenTemplates}>양식 고르기</button>
        <small>한꺼번에 골라도 돼요. 최대 {MAX_PHOTOS}장</small>
      </div>
    </div>
  )
}
