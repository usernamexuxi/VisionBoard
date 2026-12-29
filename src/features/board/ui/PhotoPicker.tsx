import type { ChangeEvent, ReactNode } from 'react'
import styles from './Board.module.css'

interface Props {
  onPick: (files: readonly File[]) => void
  disabled: boolean
  children: ReactNode
}

export function PhotoPicker({ onPick, disabled, children }: Props) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])]
    // 비우지 않으면 같은 사진을 다시 골랐을 때 변경으로 치지 않는다
    event.target.value = ''
    if (files.length > 0) onPick(files)
  }
  return (
    <label className={styles.primary}>
      {children}
      <input
        className={styles.fileInput}
        type="file"
        accept="image/*"
        multiple
        disabled={disabled}
        onChange={handleChange}
      />
    </label>
  )
}
