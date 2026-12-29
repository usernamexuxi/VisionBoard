import { useEffect, useRef, useState } from 'react'
import { findSaveTarget } from '../api/saveTarget.ts'
import type { SaveImage } from '../api/saveTarget.ts'
import styles from './Board.module.css'

interface Props {
  blob: Blob
  onClose: () => void
}

export function SaveSheet({ blob, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [url, setUrl] = useState<string>()
  const [save, setSave] = useState<SaveImage | null>(null)
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    dialogRef.current?.showModal()
    const objectUrl = URL.createObjectURL(blob)
    setUrl(objectUrl)
    let cancelled = false
    findSaveTarget(blob).then(
      (target) => { if (!cancelled) setSave(() => target) },
      (error: unknown) => console.error('저장 방법을 확인하지 못함', error),
    )
    return () => {
      cancelled = true
      URL.revokeObjectURL(objectUrl)
    }
  }, [blob])

  async function handleSave() {
    if (!save) return
    setHasFailed(false)
    try {
      await save(blob)
    } catch (error) {
      console.error('이미지 저장 실패', error)
      setHasFailed(true)
    }
  }

  return (
    <dialog ref={dialogRef} className={styles.sheet} onClose={onClose} aria-labelledby="save-title">
      <h2 id="save-title">배경화면이 완성됐어요</h2>
      {url && <img className={styles.result} src={url} alt="완성된 비전보드 배경화면" />}
      <p role="status">
        {hasFailed
          ? '버튼으로 저장하지 못했어요. 이미지를 길게 눌러 저장해 주세요.'
          : '아이폰에서는 이미지를 길게 눌러 사진 앱에 저장할 수 있어요.'}
      </p>
      <div className={styles.sheetActions}>
        {save && <button type="button" className={styles.primary} onClick={handleSave}>이미지 저장</button>}
        <button type="button" onClick={() => dialogRef.current?.close()}>계속 꾸미기</button>
      </div>
    </dialog>
  )
}
