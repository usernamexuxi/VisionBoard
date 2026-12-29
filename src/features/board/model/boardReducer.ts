import { fillBoard, scatter } from './arrange.ts'
import { MAX_PHOTOS } from './types.ts'
import type { NewPhoto, Photo } from './types.ts'

const HISTORY_LIMIT = 50

export interface BoardState {
  /** 뒤에서 앞 순서 */
  photos: readonly Photo[]
  selectedId: string | null
  past: readonly (readonly Photo[])[]
  future: readonly (readonly Photo[])[]
}

export type BoardAction =
  | { type: 'restore'; photos: readonly Photo[] }
  | { type: 'add'; photos: readonly NewPhoto[] }
  | { type: 'select'; id: string | null }
  /** 손동작 하나가 되돌리기 한 번이 되도록, 움직이기 시작할 때 한 번만 보낸다 */
  | { type: 'beginChange' }
  | { type: 'change'; photo: Photo }
  | { type: 'fill' }
  | { type: 'bringToFront'; id: string }
  | { type: 'sendToBack'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'clear' }
  | { type: 'undo' }
  | { type: 'redo' }

export const emptyBoard: BoardState = { photos: [], selectedId: null, past: [], future: [] }

function remember(state: BoardState): BoardState {
  return { ...state, past: [...state.past, state.photos].slice(-HISTORY_LIMIT), future: [] }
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
    photos: previous,
    selectedId: null,
    past: state.past.slice(0, -1),
    future: [state.photos, ...state.future],
  }
}

function redo(state: BoardState): BoardState {
  const [next, ...rest] = state.future
  if (!next) return state
  return { photos: next, selectedId: null, past: [...state.past, state.photos], future: rest }
}

export function boardReducer(state: BoardState, action: BoardAction): BoardState {
  switch (action.type) {
    case 'restore':
      return { ...emptyBoard, photos: action.photos }
    case 'add': {
      const accepted = action.photos.slice(0, MAX_PHOTOS - state.photos.length)
      const added = state.photos.length === 0 ? fillBoard(accepted) : scatter(accepted)
      return commit(state, [...state.photos, ...added], null)
    }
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
      return commit(state, fillBoard(state.photos), null)
    case 'bringToFront':
      return reorder(state, action.id, 'front')
    case 'sendToBack':
      return reorder(state, action.id, 'back')
    case 'remove':
      return commit(state, state.photos.filter((photo) => photo.id !== action.id), null)
    case 'clear':
      return commit(state, [], null)
    case 'undo':
      return undo(state)
    case 'redo':
      return redo(state)
  }
}
