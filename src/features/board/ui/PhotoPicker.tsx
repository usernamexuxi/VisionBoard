import type { ReactNode } from 'react'
import styles from './Board.module.css'
import { FileInput } from './FileInput.tsx'

interface Props {
  onPick: (files: readonly File[]) => void
  disabled: boolean
  children: ReactNode
}

export function PhotoPicker({ onPick, disabled, children }: Props) {
  return (
    <label className={styles.primary}>
      {children}
      <FileInput onPick={onPick} disabled={disabled} />
    </label>
  )
}
