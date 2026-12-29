import { useEffect, useRef } from 'react'
import { TEMPLATES, slotsOf } from '../model/templates.ts'
import { BOARD_WIDTH } from '../model/types.ts'
import styles from './Board.module.css'
import sheet from './TemplateSheet.module.css'

interface Props {
  photoCount: number
  boardHeight: number
  currentId: string | null
  onChoose: (templateId: string | null) => void
  onClose: () => void
}

export function TemplateSheet({ photoCount, boardHeight, currentId, onChoose, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  function choose(templateId: string | null) {
    onChoose(templateId)
    dialogRef.current?.close()
  }

  return (
    <dialog ref={dialogRef} className={styles.sheet} onClose={onClose} aria-labelledby="template-title">
      <h2 id="template-title">비전보드 양식</h2>
      <div className={sheet.grid}>
        {TEMPLATES.map(({ id, count }) => {
          const extra = photoCount - count
          return (
            <button
              key={id}
              type="button"
              className={sheet.template}
              aria-pressed={id === currentId}
              disabled={extra > 0}
              onClick={() => choose(id)}
            >
              <svg viewBox={`0 0 ${BOARD_WIDTH} ${boardHeight}`} aria-hidden="true">
                {slotsOf(id, boardHeight).map(({ x, y, width, height }) => (
                  <rect key={`${x}-${y}`} x={x - width / 2} y={y - height / 2} width={width} height={height} />
                ))}
              </svg>
              <span>{count}장</span>
              {extra > 0 && <small>{extra}장 빼면 가능</small>}
            </button>
          )
        })}
      </div>
      <div className={styles.sheetActions}>
        {currentId && <button type="button" onClick={() => choose(null)}>양식 끄기</button>}
        <button type="button" onClick={() => dialogRef.current?.close()}>닫기</button>
      </div>
    </dialog>
  )
}
