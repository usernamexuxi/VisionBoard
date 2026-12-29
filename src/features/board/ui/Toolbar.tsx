import type { Dispatch } from 'react'
import type { BoardAction, BoardState } from '../model/boardReducer.ts'
import { MAX_PHOTOS } from '../model/types.ts'
import styles from './Board.module.css'
import { PhotoPicker } from './PhotoPicker.tsx'

interface Props {
  state: BoardState
  dispatch: Dispatch<BoardAction>
  onPick: (files: readonly File[]) => void
  onOpenRemove: () => void
  onOpenTemplates: () => void
  disabled: boolean
}

export function Toolbar({ state, dispatch, onPick, onOpenRemove, onOpenTemplates, disabled }: Props) {
  const { selectedId } = state
  if (selectedId) {
    return (
      <div className={styles.toolbar} role="toolbar" aria-label="고른 사진">
        <button type="button" onClick={() => dispatch({ type: 'bringToFront', id: selectedId })}>맨 앞으로</button>
        <button type="button" onClick={() => dispatch({ type: 'sendToBack', id: selectedId })}>맨 뒤로</button>
        <button type="button" onClick={() => dispatch({ type: 'remove', ids: [selectedId] })}>삭제</button>
        <button type="button" onClick={() => dispatch({ type: 'select', id: null })}>선택 해제</button>
      </div>
    )
  }
  const count = state.photos.length
  const isEmpty = count === 0
  return (
    <div className={styles.toolbar} role="toolbar" aria-label="보드">
      <PhotoPicker onPick={onPick} disabled={disabled || count >= MAX_PHOTOS}>
        추가 {count}/{MAX_PHOTOS}
      </PhotoPicker>
      <button type="button" disabled={disabled || isEmpty} onClick={onOpenRemove}>빼기</button>
      <button type="button" disabled={isEmpty} onClick={() => dispatch({ type: 'fill' })}>꽉 채우기</button>
      <button type="button" disabled={disabled} onClick={onOpenTemplates}>양식</button>
    </div>
  )
}
