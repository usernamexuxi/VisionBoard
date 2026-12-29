import { fillBoard, scatter } from './arrange.ts'
import { emptySlots, startingAt } from './templates.ts'
import { MAX_PHOTOS } from './types.ts'
import type { BoardContent, NewPhoto, Photo } from './types.ts'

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

export const emptyBoard: BoardState = { photos: [], templateId: null, selectedId: null, past: [], future: [] }

const contentOf = ({ photos, templateId }: BoardState): BoardContent => ({ photos, templateId })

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
function place({ photos, templateId }: BoardContent, added: readonly NewPhoto[], firstSlot = 0): Photo[] {
  if (!templateId && photos.length === 0) return fillBoard(added)
  const slots = startingAt(emptySlots(templateId, photos), firstSlot)
  const inSlots = added.slice(0, slots.length).flatMap(({ id, aspect }, order) => {
    const slot = slots[order]
    if (!slot) return []
    const { index, ...frame } = slot
    return [{ id, aspect, ...frame, rotation: 0, slot: index }]
  })
  return [...inSlots, ...scatter(added.slice(slots.length))]
}

function applyTemplate(state: BoardState, templateId: string | null): BoardState {
  if (templateId) {
    const photos = place({ photos: [], templateId }, state.photos)
    return { ...commit(state, photos, null), templateId }
  }
  const photos = state.photos.map(({ slot: _slot, ...photo }) => photo)
  return { ...commit(state, photos, null), templateId }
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
      return { ...commit(state, fillBoard(state.photos), null), templateId: null }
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
