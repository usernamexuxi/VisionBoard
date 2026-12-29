import { BOARD_WIDTH } from './types.ts'
import type { NewPhoto, Photo } from './types.ts'

const GAP = 3
const ADDED_WIDTH = 120
const ADDED_COLUMNS = 3
const ADDED_ROWS = 5

function splitIntoRows<T>(items: readonly T[], rowCount: number): T[][] {
  return Array.from({ length: rowCount }, (_, row) =>
    items.slice(
      Math.floor((row * items.length) / rowCount),
      Math.floor(((row + 1) * items.length) / rowCount),
    ),
  )
}

const aspectSum = (row: readonly NewPhoto[]) => row.reduce((sum, photo) => sum + photo.aspect, 0)

/** 사진이 가장 덜 잘리는 줄 수를 고른다: 원본 비율로 쌓은 높이가 화면 높이에 가장 가까운 것. */
function chooseRows(photos: readonly NewPhoto[], boardHeight: number): NewPhoto[][] {
  let best = [photos.slice()]
  let bestError = Infinity
  for (let rowCount = 1; rowCount <= photos.length; rowCount++) {
    const rows = splitIntoRows(photos, rowCount)
    const stacked = rows.reduce((sum, row) => sum + BOARD_WIDTH / aspectSum(row), 0)
    const error = Math.abs(Math.log(stacked / boardHeight))
    if (error < bestError) {
      best = rows
      bestError = error
    }
  }
  return best
}

/** 모든 사진으로 화면을 빈틈없이 채운다. */
export function fillBoard(photos: readonly NewPhoto[], boardHeight: number): Photo[] {
  if (photos.length === 0) return []
  const rows = chooseRows(photos, boardHeight)
  const naturalHeights = rows.map((row) => 1 / aspectSum(row))
  const naturalTotal = naturalHeights.reduce((sum, height) => sum + height, 0)
  const usableHeight = boardHeight - GAP * (rows.length - 1)
  let top = 0
  return rows.flatMap((row, rowIndex) => {
    const height = ((naturalHeights[rowIndex] ?? 0) / naturalTotal) * usableHeight
    const usableWidth = BOARD_WIDTH - GAP * (row.length - 1)
    const total = aspectSum(row)
    const centerY = top + height / 2
    let left = 0
    top += height + GAP
    return row.map(({ id, aspect }) => {
      const width = (aspect / total) * usableWidth
      const placed = { id, aspect, width, height, x: left + width / 2, y: centerY, rotation: 0 }
      left += width + GAP
      return placed
    })
  })
}

/** 이미 꾸민 배치를 건드리지 않도록, 나중에 추가한 사진은 위에 흩어 놓는다. */
export function scatter(photos: readonly NewPhoto[], boardHeight: number): Photo[] {
  return photos.map(({ id, aspect }, index) => ({
    id,
    aspect,
    width: ADDED_WIDTH,
    height: ADDED_WIDTH / aspect,
    x: (((index + 1) % ADDED_COLUMNS) + 0.5) * (BOARD_WIDTH / ADDED_COLUMNS),
    y: (((Math.floor(index / ADDED_COLUMNS) + 2) % ADDED_ROWS) + 0.5) * (boardHeight / ADDED_ROWS),
    rotation: 0,
  }))
}
