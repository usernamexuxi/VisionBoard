import { useEffect, useRef } from 'react'
import { TEMPLATES } from '../model/templates.ts'
import { BOARD } from '../model/types.ts'
import styles from './Board.module.css'
import sheet from './TemplateSheet.module.css'

interface Props {
  photoCount: number
  currentId: string | null
  onChoose: (templateId: string | null) => void
  onClose: () => void
}

export function TemplateSheet({ photoCount, currentId, onChoose, onClose }: Props) {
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
        {TEMPLATES.map(({ id, slots }) => {
          const extra = photoCount - slots.length
          return (
            <button
              key={id}
              type="button"
              className={sheet.template}
              aria-pressed={id === currentId}
              disabled={extra > 0}
              onClick={() => choose(id)}
            >
              <svg viewBox={`0 0 ${BOARD.width} ${BOARD.height}`} aria-hidden="true">
                {slots.map(({ x, y, width, height }) => (
                  <rect key={`${x}-${y}`} x={x - width / 2} y={y - height / 2} width={width} height={height} />
                ))}
              </svg>
              <span>{slots.length}장</span>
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
