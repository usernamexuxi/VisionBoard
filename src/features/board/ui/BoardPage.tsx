import { useLayoutEffect, useRef, useState } from 'react'
import { exportPng } from '../model/drawBoard.ts'
import { containsFrame } from '../model/geometry.ts'
import { emptySlots } from '../model/templates.ts'
import { BOARD } from '../model/types.ts'
import type { Point } from '../model/types.ts'
import { useBoard } from '../model/useBoard.ts'
import styles from './Board.module.css'
import { BoardCanvas } from './BoardCanvas.tsx'
import { EmptyBoard } from './EmptyBoard.tsx'
import { FileInput } from './FileInput.tsx'
import { RemoveSheet } from './RemoveSheet.tsx'
import { SaveSheet } from './SaveSheet.tsx'
import { TemplateSheet } from './TemplateSheet.tsx'
import { Toolbar } from './Toolbar.tsx'

export function BoardPage() {
  const { state, dispatch, images, status, progress, notice, setNotice, addFiles } = useBoard()
  const [isClockVisible, setIsClockVisible] = useState(true)
  const [result, setResult] = useState<Blob | null>(null)
  const [isChoosingTemplate, setIsChoosingTemplate] = useState(false)
  const slotInput = useRef<HTMLInputElement>(null)
  const tappedSlot = useRef(0)
  const [isRemoving, setIsRemoving] = useState(false)
  const isBusy = status === 'loading' || progress !== null
  useLayoutEffect(() => {
    // 보드 비율은 폰마다 달라 실행 중에만 알 수 있으므로 토큰으로 넘긴다
    document.documentElement.style.setProperty('--board-ratio', String(BOARD.width / BOARD.height))
  }, [])
  const isEmpty = state.photos.length === 0
  const isUntouched = isEmpty && !state.templateId

  function handleTapBackground(point: Point) {
    const slot = emptySlots(state.templateId, state.photos).find((frame) => containsFrame(frame, point))
    if (!slot) return
    tappedSlot.current = slot.index
    slotInput.current?.click()
  }

  async function handleFinish() {
    try {
      setResult(await exportPng(state.photos, images))
    } catch (error) {
      console.error('배경화면 만들기 실패', error)
      setNotice('배경화면을 만들지 못했어요. 다른 탭을 닫고 다시 눌러 주세요.')
    }
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.hidden}>VisionBoard</h1>
      <div className={styles.topbar}>
        <button type="button" disabled={state.past.length === 0} onClick={() => dispatch({ type: 'undo' })}>되돌리기</button>
        <button type="button" disabled={state.future.length === 0} onClick={() => dispatch({ type: 'redo' })}>다시</button>
        <button type="button" aria-pressed={isClockVisible} onClick={() => setIsClockVisible(!isClockVisible)}>시계</button>
        <button type="button" className={styles.primary} disabled={isEmpty || isBusy} onClick={handleFinish}>완성</button>
      </div>
      <div className={styles.stage}>
        <div className={styles.phone}>
          <BoardCanvas
            state={state}
            dispatch={dispatch}
            images={images}
            isClockVisible={isClockVisible && !isUntouched}
            onTapBackground={handleTapBackground}
          />
          {isUntouched && !isBusy && (
            <EmptyBoard
              onPick={(files) => void addFiles(files)}
              onOpenTemplates={() => setIsChoosingTemplate(true)}
              disabled={isBusy}
            />
          )}
          {isBusy && (
            <p className={styles.busy} role="status">
              {progress ? `사진 넣는 중 ${progress.done + 1} / ${progress.total}` : '불러오는 중'}
            </p>
          )}
        </div>
      </div>
      {notice && (
        <div className={styles.notice} role="alert">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}>닫기</button>
        </div>
      )}
      <Toolbar
        state={state}
        dispatch={dispatch}
        onPick={(files) => void addFiles(files)}
        onOpenRemove={() => setIsRemoving(true)}
        onOpenTemplates={() => setIsChoosingTemplate(true)}
        disabled={isBusy}
      />
      <FileInput
        ref={slotInput}
        label="누른 칸에 사진 넣기"
        onPick={(files) => void addFiles(files, tappedSlot.current)}
        disabled={isBusy}
      />
      {isChoosingTemplate && (
        <TemplateSheet
          photoCount={state.photos.length}
          currentId={state.templateId}
          onChoose={(templateId) => dispatch({ type: 'useTemplate', templateId })}
          onClose={() => setIsChoosingTemplate(false)}
        />
      )}
      {isRemoving && (
        <RemoveSheet
          photos={state.photos}
          images={images}
          onRemove={(ids) => dispatch({ type: 'remove', ids })}
          onClose={() => setIsRemoving(false)}
        />
      )}
      {result && <SaveSheet blob={result} onClose={() => setResult(null)} />}
    </main>
  )
}
