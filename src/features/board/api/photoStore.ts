import { DEFAULT_SIZE, sizeOfThisPhone } from '../model/phones.ts'
import type { BoardContent, Photo, WallpaperSize } from '../model/types.ts'

const DB_NAME = 'vision-board'
const IMAGES = 'images'
const BOARDS = 'boards'
const CURRENT = 'current'

/** 예전에는 사진 목록만, 그다음에는 화면 크기 없이 저장했다. 그때 만들던 보드도 그대로 열려야 한다. */
type StoredBoard = Photo[] | (Omit<BoardContent, 'size'> & { size?: WallpaperSize })

function upgrade(stored: StoredBoard | undefined): BoardContent {
  if (!stored) return { photos: [], templateId: null, size: DEFAULT_SIZE }
  const content = Array.isArray(stored) ? { photos: stored, templateId: null } : stored
  // 크기를 저장하지 않던 때에는 늘 열어 본 폰의 크기로 만들었다
  return { size: sizeOfThisPhone() ?? DEFAULT_SIZE, ...content }
}

export interface SavedBoard {
  content: BoardContent
  blobs: Map<string, Blob>
}

function settle<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function finished(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

let connection: Promise<IDBDatabase> | undefined

async function openDatabase(): Promise<IDBDatabase> {
  const request = indexedDB.open(DB_NAME, 1)
  request.onupgradeneeded = () => {
    request.result.createObjectStore(IMAGES)
    request.result.createObjectStore(BOARDS)
  }
  return settle(request)
}

function database(): Promise<IDBDatabase> {
  connection ??= openDatabase()
  return connection
}

export async function saveImage(id: string, blob: Blob): Promise<void> {
  // WebKit 은 개인정보 보호 창 같은 임시 저장소에 Blob 을 넣지 못해 바이트로 바꿔 넣는다
  const bytes = await blob.arrayBuffer()
  const transaction = (await database()).transaction(IMAGES, 'readwrite')
  transaction.objectStore(IMAGES).put(bytes, id)
  return finished(transaction)
}

export async function saveBoard({ photos, templateId, size }: BoardContent): Promise<void> {
  const transaction = (await database()).transaction(BOARDS, 'readwrite')
  transaction.objectStore(BOARDS).put({ photos, templateId, size }, CURRENT)
  return finished(transaction)
}

/** 삭제한 사진은 되돌리기를 위해 남겨 두었다가, 다음에 열 때 여기서 정리한다. */
export async function loadBoard(): Promise<SavedBoard> {
  const transaction = (await database()).transaction([IMAGES, BOARDS], 'readwrite')
  const done = finished(transaction)
  const images = transaction.objectStore(IMAGES)
  const [saved, ids, values] = await Promise.all([
    settle<StoredBoard | undefined>(transaction.objectStore(BOARDS).get(CURRENT)),
    settle(images.getAllKeys()),
    settle<ArrayBuffer[]>(images.getAll()),
  ])
  const content = upgrade(saved)
  const used = new Set(content.photos.map((photo) => photo.id))
  const blobs = new Map<string, Blob>()
  ids.forEach((key, index) => {
    const id = String(key)
    const bytes = values[index]
    if (bytes && used.has(id)) blobs.set(id, new Blob([bytes], { type: 'image/jpeg' }))
    else images.delete(key)
  })
  await done
  return { content: { ...content, photos: content.photos.filter((photo) => blobs.has(photo.id)) }, blobs }
}
