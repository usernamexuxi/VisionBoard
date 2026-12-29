import type { ChangeEvent, Ref } from 'react'
import styles from './Board.module.css'

interface Props {
  onPick: (files: readonly File[]) => void
  disabled: boolean
  ref?: Ref<HTMLInputElement>
  /** 눈에 보이는 이름표가 없을 때만 넣는다 */
  label?: string
}

export function FileInput({ onPick, disabled, ref, label }: Props) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])]
    // 비우지 않으면 같은 사진을 다시 골랐을 때 변경으로 치지 않는다
    event.target.value = ''
    if (files.length > 0) onPick(files)
  }
  return (
    <input
      ref={ref}
      className={styles.fileInput}
      type="file"
      accept="image/*"
      multiple
      disabled={disabled}
      aria-label={label}
      tabIndex={label ? -1 : undefined}
      onChange={handleChange}
    />
  )
}
