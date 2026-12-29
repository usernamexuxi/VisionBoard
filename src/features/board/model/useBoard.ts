import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { openPhoto } from '../api/importPhoto.ts'
import { loadBoard, saveBoard, saveImage } from '../api/photoStore.ts'
import { boardReducer, emptyBoard } from './boardReducer.ts'
import type { PhotoImage } from './types.ts'
import { describeSkipped, importPhotos } from './importPhotos.ts'

const SAVE_DELAY_MS = 300
const NOT_SAVED = '이 브라우저에 저장하지 못했어요. 창을 닫기 전에 배경화면을 저장해 주세요.'

export interface ImportProgress {
  done: number
  total: number
}

export function useBoard() {
  const [state, dispatch] = useReducer(boardReducer, emptyBoard)
  const [status, setStatus] = useState<'loading' | 'ready'>('loading')
  const [progress, setProgress] = useState<ImportProgress | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const images = useRef(new Map<string, PhotoImage>()).current
  const canPersist = useRef(false)

  useEffect(() => {
    let cancelled = false
    async function restore() {
      try {
        const { content, blobs } = await loadBoard()
        for (const [id, blob] of blobs) images.set(id, await openPhoto(blob))
        if (cancelled) return
        // 불러오기에 실패한 채로 저장하면 이전 작업을 빈 보드로 덮어쓰므로, 성공했을 때만 켠다
        canPersist.current = true
        dispatch({ type: 'restore', content })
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
      saveBoard({ photos: state.photos, templateId: state.templateId, size: state.size }).catch((error: unknown) => {
        console.error('보드 저장 실패', error)
        setNotice(NOT_SAVED)
      })
    }, SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [state.photos, state.templateId, state.size, status])

  const addFiles = useCallback(async (files: readonly File[], firstSlot?: number) => {
    // 불러오기가 끝나기 전에 넣은 사진은 저장되지 않아 다음에 열 때 사라진다
    if (status !== 'ready') return
    let isStored = true
    setNotice(null)
    const result = await importPhotos(files, {
      existing: state.photos.flatMap(({ id }) => images.get(id) ?? []),
      onProgress: (done) => setProgress({ done, total: files.length }),
      store: async (id, blob) => {
        if (!canPersist.current) return
        await saveImage(id, blob).catch((error: unknown) => {
          console.error('사진 자동 저장 실패', error)
          isStored = false
        })
      },
    })
    setProgress(null)
    for (const { id, image } of result.added) images.set(id, image)
    if (result.added.length > 0) {
      const photos = result.added.map(({ id, image }) => ({ id, aspect: image.preview.naturalWidth / image.preview.naturalHeight }))
      dispatch({ type: 'add', photos, firstSlot })
    }
    const messages = [...describeSkipped(result), ...(isStored ? [] : [NOT_SAVED])]
    if (messages.length > 0) setNotice(messages.join(' '))
  }, [images, state.photos, status])

  return { state, dispatch, images, status, progress, notice, setNotice, addFiles }
}
