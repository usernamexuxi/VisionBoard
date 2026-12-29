import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { PHONE_GROUPS, SIZE_LIMITS, isSameSize, isValidSize, sizeOfThisPhone } from '../model/phones.ts'
import type { WallpaperSize } from '../model/types.ts'
import styles from './Board.module.css'
import sheet from './PhoneSheet.module.css'

interface Props {
  size: WallpaperSize
  onChoose: (size: WallpaperSize) => void
  onClose: () => void
}

export function PhoneSheet({ size, onChoose, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [width, setWidth] = useState(String(size.width))
  const [height, setHeight] = useState(String(size.height))
  const [hasError, setHasError] = useState(false)
  const [thisPhone] = useState(sizeOfThisPhone)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  function choose(chosen: WallpaperSize) {
    onChoose({ width: chosen.width, height: chosen.height })
    dialogRef.current?.close()
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const typed = { width: Number(width), height: Number(height) }
    if (isValidSize(typed)) choose(typed)
    else setHasError(true)
  }

  const option = (name: string, phone: WallpaperSize) => (
    <button key={name} type="button" className={sheet.option} aria-pressed={isSameSize(phone, size)} onClick={() => choose(phone)}>
      <span>{name}</span>
      <small>{phone.width}×{phone.height}</small>
    </button>
  )

  return (
    <dialog ref={dialogRef} className={styles.sheet} onClose={onClose} aria-labelledby="phone-title">
      <h2 id="phone-title">어떤 폰에 쓸까요?</h2>
      <div className={sheet.list}>
        {thisPhone && option('지금 보고 있는 폰', thisPhone)}
        {PHONE_GROUPS.map((group) => (
          <section key={group.name}>
            <h3>{group.name}</h3>
            {group.phones.map((phone) => option(phone.name, phone))}
          </section>
        ))}
        <form onSubmit={handleSubmit} noValidate>
          <h3>직접 입력</h3>
          <div className={sheet.fields}>
            <label>가로<input inputMode="numeric" value={width} onChange={(event) => setWidth(event.target.value)} /></label>
            <label>세로<input inputMode="numeric" value={height} onChange={(event) => setHeight(event.target.value)} /></label>
            <button type="submit" className={styles.primary}>적용</button>
          </div>
          {hasError && (
            <p role="alert">
              가로 {SIZE_LIMITS.minWidth}~{SIZE_LIMITS.maxWidth}, 세로 {SIZE_LIMITS.minHeight}~{SIZE_LIMITS.maxHeight} 사이
              숫자로, 세로를 가로보다 길게 적어 주세요.
            </p>
          )}
        </form>
      </div>
      <button type="button" onClick={() => dialogRef.current?.close()}>닫기</button>
    </dialog>
  )
}
