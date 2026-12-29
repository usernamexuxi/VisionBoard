import { BOARD_WIDTH, boardHeightOf } from './types.ts'
import type { BoardContent, Slot } from './types.ts'

const GAP = 3

interface Template {
  id: string
  count: number
  rows: readonly string[]
}

/** 같은 글자가 이어진 네모가 사진 한 칸이다. 글자가 처음 나오는 순서대로 사진이 채워진다. */
export function parseSlots(rows: readonly string[], boardHeight: number): Slot[] {
  const columnWidth = (BOARD_WIDTH + GAP) / (rows[0]?.length ?? 1)
  const rowHeight = (boardHeight + GAP) / rows.length
  const letters = [...new Set(rows.join(''))]
  return letters.map((letter) => {
    const top = rows.findIndex((row) => row.includes(letter))
    const bottom = rows.findLastIndex((row) => row.includes(letter))
    const left = rows[top]?.indexOf(letter) ?? 0
    const right = rows[top]?.lastIndexOf(letter) ?? 0
    const width = (right - left + 1) * columnWidth - GAP
    const height = (bottom - top + 1) * rowHeight - GAP
    return { x: left * columnWidth + width / 2, y: top * rowHeight + height / 2, width, height }
  })
}

function evenRows(columns: number, rowCount: number): string[] {
  return Array.from({ length: rowCount }, (_, row) =>
    String.fromCodePoint(...Array.from({ length: columns }, (_, column) => 65 + row * columns + column)),
  )
}

// 6×13 칸이면 요즘 폰 비율에서 한 칸이 거의 정사각형이 된다
const LAYOUTS: readonly (readonly string[])[] = [
  ['AAAAAA', 'AAAAAA', 'AAAAAA', 'BBBCCC', 'BBBCCC', 'BBBCCC', 'DDEEEE', 'DDEEEE', 'DDEEEE', 'FFFFGG', 'FFFFGG', 'HHHIII', 'HHHIII'],
  ['AAAABB', 'AAAABB', 'AAAACC', 'AAAACC', 'DDEEFF', 'DDEEFF', 'GGHHHI', 'GGHHHJ', 'GGKKLL', 'MMNNNN', 'MMNNNN', 'OONNNN', 'OONNNN'],
  evenRows(3, 6),
  ['AAABBB', 'AAABBB', 'AAABBB', 'CCDDEE', 'CCDDEE', 'FFFGGH', 'FFFGGI', 'FFFJJJ', 'KKLLMM', 'KKLLMM', 'NOOPPP', 'NOOPPP', 'QRRSTT'],
  ['AAAABB', 'AAAABB', 'AAAACC', 'AAAACC', 'DEEFFG', 'DEEFFG', 'HHHIIJ', 'HHHIIK', 'LMMNNO', 'LMMNNP', 'QQRSST', 'UVVWWX', 'UVVWWX'],
  evenRows(4, 7),
  ['AAABBC', 'AAABBD', 'AAAEEE', 'FFGGHH', 'FFGGHH', 'IJJKKL', 'IJJKKM', 'NNOOPP', 'NNOOPP', 'QRRSTT', 'UUVWWX', 'UUVWWY', 'Zaabcd'],
  evenRows(3, 11),
]

export const TEMPLATES: readonly Template[] = LAYOUTS.map((rows) => {
  const count = new Set(rows.join('')).size
  return { id: `photos-${count}`, count, rows }
})

export function slotsOf(templateId: string | null, boardHeight: number): readonly Slot[] {
  const template = TEMPLATES.find(({ id }) => id === templateId)
  return template ? parseSlots(template.rows, boardHeight) : []
}

export interface EmptySlot extends Slot {
  index: number
}

/** 사진을 칸 밖으로 옮겨도 그 칸은 쓰는 중으로 본다. 사진을 빼야 다시 빈칸이 된다. */
export function emptySlots({ templateId, photos, size }: BoardContent): EmptySlot[] {
  const used = new Set(photos.map(({ slot }) => slot))
  return slotsOf(templateId, boardHeightOf(size)).flatMap((slot, index) => (used.has(index) ? [] : [{ ...slot, index }]))
}

/** 누른 칸부터 차례로 채우고, 끝까지 가면 앞쪽 빈칸으로 돌아온다. */
export function startingAt(slots: readonly EmptySlot[], firstSlot: number): EmptySlot[] {
  return [...slots.filter(({ index }) => index >= firstSlot), ...slots.filter(({ index }) => index < firstSlot)]
}
