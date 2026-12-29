import { useEffect, useMemo, useRef, useState } from 'react'
import { findSaveTarget } from '../api/saveTarget.ts'
import styles from './Board.module.css'

interface Props {
  blob: Blob
  onClose: () => void
}

export function SaveSheet({ blob, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [url, setUrl] = useState<string>()
  const [hasFailed, setHasFailed] = useState(false)
  const target = useMemo(() => findSaveTarget(blob), [blob])

  useEffect(() => {
    dialogRef.current?.showModal()
    const objectUrl = URL.createObjectURL(blob)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [blob])

  async function handleSave() {
    setHasFailed(false)
    try {
      await target.save(blob)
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
        {hasFailed ? '다운로드하지 못했어요. 이미지를 길게 눌러 저장해 주세요.' : target.hint}
      </p>
      <div className={styles.sheetActions}>
        <button type="button" onClick={() => dialogRef.current?.close()}>계속 꾸미기</button>
        <button type="button" className={styles.primary} onClick={handleSave}>다운로드</button>
      </div>
    </dialog>
  )
}
