import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { decodeImage, shrinkPhoto } from '../api/importPhoto.ts'
import { loadBoard, saveBoard, saveImage } from '../api/photoStore.ts'
import { boardReducer, emptyBoard } from './boardReducer.ts'
import { MAX_PHOTOS } from './types.ts'
import type { NewPhoto } from './types.ts'

const SAVE_DELAY_MS = 300
const NOT_SAVED = '이 브라우저에 저장하지 못했어요. 창을 닫기 전에 배경화면을 저장해 주세요.'

export interface ImportProgress {
  done: number
  total: number
}

// crypto.randomUUID 는 HTTPS 전용이라 같은 와이파이의 http 주소에서는 쓸 수 없다
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

export function useBoard() {
  const [state, dispatch] = useReducer(boardReducer, emptyBoard)
  const [status, setStatus] = useState<'loading' | 'ready'>('loading')
  const [progress, setProgress] = useState<ImportProgress | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const images = useRef(new Map<string, HTMLImageElement>()).current
  const canPersist = useRef(false)

  useEffect(() => {
    let cancelled = false
    async function restore() {
      try {
        const { photos, blobs } = await loadBoard()
        for (const [id, blob] of blobs) images.set(id, await decodeImage(blob))
        if (cancelled) return
        // 불러오기에 실패한 채로 저장하면 이전 작업을 빈 보드로 덮어쓰므로, 성공했을 때만 켠다
        canPersist.current = true
        dispatch({ type: 'restore', photos })
      } catch (error) {
        console.error('저장된 보드를 불러오지 못함', error)
        if (!cancelled) setNotice('이전 작업을 불러오지 못했어요. 지금 만드는 보드는 자동 저장되지 않아요.')
      }
      if (!cancelled) setStatus('ready')
    }
    void restore()
    return () => {
      cancelled = true
    }
  }, [images])

  useEffect(() => {
    if (status !== 'ready' || !canPersist.current) return
    const timer = setTimeout(() => {
      saveBoard(state.photos).catch((error: unknown) => {
        console.error('보드 저장 실패', error)
        setNotice(NOT_SAVED)
      })
    }, SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [state.photos, status])

  const photoCount = state.photos.length
  const addFiles = useCallback(async (picked: readonly File[]) => {
    // 불러오기가 끝나기 전에 넣은 사진은 저장되지 않아 다음에 열 때 사라진다
    if (status !== 'ready') return
    const files = picked.slice(0, MAX_PHOTOS - photoCount)
    const overflow = picked.length - files.length
    const added: NewPhoto[] = []
    let isStored = true
    setNotice(null)
    // 한꺼번에 풀면 메모리가 치솟으므로 한 장씩 처리한다
    for (const [index, file] of files.entries()) {
      setProgress({ done: index, total: files.length })
      try {
        const blob = await shrinkPhoto(file)
        const image = await decodeImage(blob)
        const id = newId()
        images.set(id, image)
        added.push({ id, aspect: image.naturalWidth / image.naturalHeight })
        if (canPersist.current) {
          await saveImage(id, blob).catch((error: unknown) => {
            console.error('사진 자동 저장 실패', error)
            isStored = false
          })
        }
      } catch (error) {
        console.error('사진을 읽지 못함', error)
      }
    }
    setProgress(null)
    if (added.length > 0) dispatch({ type: 'add', photos: added })
    const failed = files.length - added.length
    const messages = [
      overflow > 0 && `최대 ${MAX_PHOTOS}장까지라 ${overflow}장은 넣지 않았어요.`,
      failed > 0 && `${failed}장은 읽을 수 없는 사진이라 빼고 넣었어요.`,
      !isStored && NOT_SAVED,
    ].filter(Boolean)
    if (messages.length > 0) setNotice(messages.join(' '))
  }, [images, photoCount, status])

  return { state, dispatch, images, status, progress, notice, setNotice, addFiles }
}
