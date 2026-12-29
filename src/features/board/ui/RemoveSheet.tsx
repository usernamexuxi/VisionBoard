import { useEffect, useRef, useState } from 'react'
import type { Photo, PhotoImages } from '../model/types.ts'
import styles from './Board.module.css'
import sheet from './RemoveSheet.module.css'

interface Props {
  photos: readonly Photo[]
  images: PhotoImages
  onRemove: (ids: readonly string[]) => void
  onClose: () => void
}

export function RemoveSheet({ photos, images, onRemove, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const isAllPicked = picked.size === photos.length

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  function toggle(id: string) {
    const next = new Set(picked)
    if (!next.delete(id)) next.add(id)
    setPicked(next)
  }

  function handleRemove() {
    onRemove([...picked])
    dialogRef.current?.close()
  }

  return (
    <dialog ref={dialogRef} className={styles.sheet} onClose={onClose} aria-labelledby="remove-title">
      <div className={sheet.heading}>
        <h2 id="remove-title">뺄 사진 고르기</h2>
        <button type="button" onClick={() => setPicked(new Set(isAllPicked ? [] : photos.map(({ id }) => id)))}>
          {isAllPicked ? '모두 해제' : '모두 고르기'}
        </button>
      </div>
      <div className={sheet.grid}>
        {photos.map(({ id }, index) => (
          <button
            key={id}
            type="button"
            className={sheet.photo}
            aria-pressed={picked.has(id)}
            aria-label={`사진 ${index + 1}`}
            onClick={() => toggle(id)}
          >
            <img src={images.get(id)?.preview.src} alt="" />
          </button>
        ))}
      </div>
      <div className={styles.sheetActions}>
        <button type="button" onClick={() => dialogRef.current?.close()}>닫기</button>
        <button type="button" className={styles.primary} disabled={picked.size === 0} onClick={handleRemove}>
          {picked.size > 0 ? `${picked.size}장 빼기` : '빼기'}
        </button>
      </div>
    </dialog>
  )
}
