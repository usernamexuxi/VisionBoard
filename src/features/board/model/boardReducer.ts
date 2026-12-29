import { fillBoard, scatter } from './arrange.ts'
import { DEFAULT_SIZE, isSameSize } from './phones.ts'
import { emptySlots, startingAt } from './templates.ts'
import { MAX_PHOTOS, boardHeightOf } from './types.ts'
import type { BoardContent, NewPhoto, Photo, WallpaperSize } from './types.ts'

const HISTORY_LIMIT = 50

export interface BoardState extends BoardContent {
  selectedId: string | null
  past: readonly BoardContent[]
  future: readonly BoardContent[]
}

export type BoardAction =
  | { type: 'restore'; content: BoardContent }
  | { type: 'add'; photos: readonly NewPhoto[]; firstSlot?: number }
  | { type: 'useTemplate'; templateId: string | null }
  | { type: 'resize'; size: WallpaperSize }
  | { type: 'select'; id: string | null }
  /** 손동작 하나가 되돌리기 한 번이 되도록, 움직이기 시작할 때 한 번만 보낸다 */
  | { type: 'beginChange' }
  | { type: 'change'; photo: Photo }
  | { type: 'fill' }
  | { type: 'bringToFront'; id: string }
  | { type: 'sendToBack'; id: string }
  | { type: 'remove'; ids: readonly string[] }
  | { type: 'undo' }
  | { type: 'redo' }

export const emptyContent: BoardContent = { photos: [], templateId: null, size: DEFAULT_SIZE }

export const emptyBoard: BoardState = { ...emptyContent, selectedId: null, past: [], future: [] }

const contentOf = ({ photos, templateId, size }: BoardState): BoardContent => ({ photos, templateId, size })

function remember(state: BoardState): BoardState {
  return { ...state, past: [...state.past, contentOf(state)].slice(-HISTORY_LIMIT), future: [] }
}

function commit(state: BoardState, photos: readonly Photo[], selectedId = state.selectedId): BoardState {
  return { ...remember(state), photos, selectedId }
}

function reorder(state: BoardState, id: string, place: 'front' | 'back'): BoardState {
  const target = state.photos.find((photo) => photo.id === id)
  if (!target) return state
  const others = state.photos.filter((photo) => photo.id !== id)
  return commit(state, place === 'front' ? [...others, target] : [target, ...others])
}

function undo(state: BoardState): BoardState {
  const previous = state.past.at(-1)
  if (!previous) return state
  return {
    ...previous,
    selectedId: null,
    past: state.past.slice(0, -1),
    future: [contentOf(state), ...state.future],
  }
}

function redo(state: BoardState): BoardState {
  const [next, ...rest] = state.future
  if (!next) return state
  return { ...next, selectedId: null, past: [...state.past, contentOf(state)], future: rest }
}

/** 템플릿의 빈칸을 먼저 채우고, 칸이 모자란 사진은 위에 흩어 놓는다. */
function place(content: BoardContent, added: readonly NewPhoto[], firstSlot = 0): Photo[] {
  const boardHeight = boardHeightOf(content.size)
  if (!content.templateId && content.photos.length === 0) return fillBoard(added, boardHeight)
  const slots = startingAt(emptySlots(content), firstSlot)
  const inSlots = added.slice(0, slots.length).flatMap(({ id, aspect }, order) => {
    const slot = slots[order]
    if (!slot) return []
    const { index, ...frame } = slot
    return [{ id, aspect, ...frame, rotation: 0, slot: index }]
  })
  return [...inSlots, ...scatter(added.slice(slots.length), boardHeight)]
}

function applyTemplate(state: BoardState, templateId: string | null): BoardState {
  if (templateId) {
    const photos = place({ photos: [], templateId, size: state.size }, state.photos)
    return { ...commit(state, photos, null), templateId }
  }
  const photos = state.photos.map(({ slot: _slot, ...photo }) => photo)
  return { ...commit(state, photos, null), templateId }
}

/** 꾸민 배치를 새 화면 비율에 맞춰 세로로 늘이거나 줄인다. 틀만 바뀌고 사진은 찌그러지지 않는다. */
function resize(state: BoardState, size: WallpaperSize): BoardState {
  if (isSameSize(state.size, size)) return state
  const ratio = boardHeightOf(size) / boardHeightOf(state.size)
  const photos = state.photos.map((photo) => ({
    ...photo,
    y: photo.y * ratio,
    // 기울인 사진은 세로만 늘이면 모양이 어색해져 자리만 옮긴다
    height: photo.rotation === 0 ? photo.height * ratio : photo.height,
  }))
  return { ...commit(state, photos, null), size }
}

export function boardReducer(state: BoardState, action: BoardAction): BoardState {
  switch (action.type) {
    case 'restore':
      return { ...emptyBoard, ...action.content }
    case 'add': {
      const accepted = action.photos.slice(0, MAX_PHOTOS - state.photos.length)
      return commit(state, [...state.photos, ...place(state, accepted, action.firstSlot)], null)
    }
    case 'useTemplate':
      return applyTemplate(state, action.templateId)
    case 'resize':
      return resize(state, action.size)
    case 'select':
      return { ...state, selectedId: action.id }
    case 'beginChange':
      return remember(state)
    case 'change':
      return {
        ...state,
        photos: state.photos.map((photo) => (photo.id === action.photo.id ? action.photo : photo)),
      }
    case 'fill':
      return { ...commit(state, fillBoard(state.photos, boardHeightOf(state.size)), null), templateId: null }
    case 'bringToFront':
      return reorder(state, action.id, 'front')
    case 'sendToBack':
      return reorder(state, action.id, 'back')
    case 'remove':
      return commit(state, state.photos.filter((photo) => !action.ids.includes(photo.id)), null)
    case 'undo':
      return undo(state)
    case 'redo':
      return redo(state)
  }
}
