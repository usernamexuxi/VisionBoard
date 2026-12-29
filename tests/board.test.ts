import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fillBoard } from '../src/features/board/model/arrange.ts'
import { boardReducer, emptyBoard } from '../src/features/board/model/boardReducer.ts'
import { isSamePhoto } from '../src/features/board/model/fingerprint.ts'
import { handleAt, handlePosition, movePhoto, pinchPhoto, resizePhoto } from '../src/features/board/model/geometry.ts'
import { DEFAULT_SIZE, PHONE_GROUPS, isValidSize, sizeOfScreen } from '../src/features/board/model/phones.ts'
import { TEMPLATES, emptySlots, slotsOf } from '../src/features/board/model/templates.ts'
import { MAX_PHOTOS, boardHeightOf } from '../src/features/board/model/types.ts'
import type { Photo } from '../src/features/board/model/types.ts'

const photo: Photo = { id: 'a', aspect: 1, x: 100, y: 200, width: 80, height: 60, rotation: 0.5 }
const BOARD = { width: 375, height: boardHeightOf(DEFAULT_SIZE) }
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`)
const many = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: String(i), aspect: [0.75, 1.33, 1][i % 3] ?? 1 }))

test('몇_장을_넣어도_화면_안을_빈틈없이_채운다', () => {
  for (const count of [1, 2, 3, 7, 31, 80]) {
    const placed = fillBoard(many(count), BOARD.height)
    assert.equal(placed.length, count)
    near(Math.min(...placed.map((p) => p.x - p.width / 2)), 0)
    near(Math.max(...placed.map((p) => p.x + p.width / 2)), 375)
    near(Math.min(...placed.map((p) => p.y - p.height / 2)), 0)
    near(Math.max(...placed.map((p) => p.y + p.height / 2)), BOARD.height)
  }
})

test('모서리를_끌면_비율과_반대쪽_모서리가_유지된다', () => {
  const resized = resizePhoto(photo, { hx: 1, hy: 1 }, { x: 0, y: 0 }, { x: 40, y: 50 })
  assert.ok(resized.width > photo.width)
  near(resized.width / resized.height, photo.width / photo.height)
  const before = handlePosition(photo, { hx: -1, hy: -1 })
  const after = handlePosition(resized, { hx: -1, hy: -1 })
  near(before.x, after.x)
  near(before.y, after.y)
})

test('변을_끌면_가로만_바뀐다', () => {
  const flat = { ...photo, rotation: 0 }
  const resized = resizePhoto(flat, { hx: 1, hy: 0 }, { x: 0, y: 0 }, { x: 30, y: 99 })
  near(resized.width, 110)
  near(resized.height, 60)
})

test('두_손가락을_벌리면_커지고_뒤집히지_않는다', () => {
  const flat = { ...photo, rotation: 0 }
  const grown = pinchPhoto(flat, [{ x: 90, y: 200 }, { x: 110, y: 200 }], [{ x: 80, y: 200 }, { x: 120, y: 200 }], 812)
  near(grown.width, 160)
  near(grown.x, 100)
  const shrunk = pinchPhoto(flat, [{ x: 0, y: 0 }, { x: 100, y: 0 }], [{ x: 0, y: 0 }, { x: 0, y: 0 }], 812)
  assert.equal(Math.min(shrunk.width, shrunk.height), 24)
})

test('보드_밖으로_끌어도_다시_잡을_수_있다', () => {
  const moved = movePhoto(photo, { x: 0, y: 0 }, { x: 9999, y: -9999 }, 812)
  assert.deepEqual([moved.x, moved.y], [375, 0])
})

test('작은_사진도_가운데를_잡으면_손잡이가_아니라_이동이다', () => {
  const small = { ...photo, width: 30, height: 30, rotation: 0 }
  assert.equal(handleAt(small, { x: 100, y: 200 }, 40), undefined)
  assert.deepEqual(handleAt(small, { x: 116, y: 216 }, 40), { hx: 1, hy: 1 })
})

test('사진을_더_넣어도_기존_배치는_그대로다', () => {
  const first = boardReducer(emptyBoard, { type: 'add', photos: many(20) })
  const second = boardReducer(first, { type: 'add', photos: [{ id: 'new', aspect: 1 }] })
  assert.deepEqual(second.photos.slice(0, 20), first.photos)
})

test('손동작_하나는_되돌리기_한_번이다', () => {
  const start = boardReducer(emptyBoard, { type: 'add', photos: many(3) })
  const target = start.photos[0]
  assert.ok(target)
  let state = boardReducer(start, { type: 'beginChange' })
  for (const x of [10, 20, 30]) state = boardReducer(state, { type: 'change', photo: { ...target, x } })
  const undone = boardReducer(state, { type: 'undo' })
  assert.deepEqual(undone.photos, start.photos)
  assert.deepEqual(boardReducer(undone, { type: 'redo' }).photos, state.photos)
})

test('최대_장수를_넘겨_넣으면_넘친_사진은_빠진다', () => {
  const first = boardReducer(emptyBoard, { type: 'add', photos: many(MAX_PHOTOS - 1) })
  const extra = ['x', 'y'].map((id) => ({ id, aspect: 1 }))
  const full = boardReducer(first, { type: 'add', photos: extra })
  assert.equal(full.photos.length, MAX_PHOTOS)
  assert.equal(full.photos.at(-1)?.id, 'x')
})

test('폰_화면_크기를_픽셀로_읽고_PC와_태블릿은_읽지_않는다', () => {
  const read = (width: number, height: number, pixelRatio: number, isTouch = true) =>
    sizeOfScreen({ width, height, pixelRatio, isTouch })
  assert.deepEqual(read(375, 812, 3), DEFAULT_SIZE)
  assert.deepEqual(read(780, 360, 3), { width: 1080, height: 2340 })
  assert.equal(read(820, 1180, 2), null)
  assert.equal(read(1920, 1080, 1, false), null)
})

test('기종_목록의_크기는_모두_쓸_수_있고_서로_다르다', () => {
  const phones = PHONE_GROUPS.flatMap((group) => group.phones)
  assert.ok(phones.every(isValidSize))
  assert.equal(new Set(phones.map(({ width, height }) => `${width}x${height}`)).size, phones.length)
  assert.equal(isValidSize({ width: NaN, height: 2000 }), false)
})

test('기종을_바꾸면_배치가_새_화면을_채우고_되돌릴_수_있다', () => {
  const start = boardReducer(emptyBoard, { type: 'add', photos: many(20) })
  const size = { width: 1080, height: 2640 }
  const resized = boardReducer(start, { type: 'resize', size })
  near(Math.max(...resized.photos.map((p) => p.y + p.height / 2)), boardHeightOf(size))
  assert.deepEqual(boardReducer(resized, { type: 'undo' }).size, DEFAULT_SIZE)
})

const print = (change: (index: number) => number, aspect = 0.75) => ({
  aspect,
  pixels: Uint8ClampedArray.from({ length: 32 * 32 * 4 }, (_, i) => 100 + change(i)),
})

test('다시_압축되어_조금_달라진_사진은_같은_사진이다', () => {
  assert.equal(isSamePhoto(print(() => 0), print((i) => i % 2)), true)
})

test('일부만_달라진_연속_촬영_사진과_비율이_다른_사진은_다른_사진이다', () => {
  assert.equal(isSamePhoto(print(() => 0), print((i) => (i < 40 ? 60 : 0))), false)
  assert.equal(isSamePhoto(print(() => 0), print(() => 0, 1.33)), false)
})

test('모든_템플릿은_칸이_겹치지_않고_화면을_채운다', () => {
  for (const { id } of TEMPLATES) {
    const slots = slotsOf(id, BOARD.height)
    assert.ok(slots.length <= MAX_PHOTOS)
    slots.forEach((a, i) => slots.slice(i + 1).forEach((b) => {
      const isApart = Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || Math.abs(a.y - b.y) >= (a.height + b.height) / 2
      assert.ok(isApart, `${id} 칸이 겹침`)
    }))
    // 칸 사이 틈(3)까지 더한 넓이가 보드와 같으면 빈 구멍이 없다
    const area = slots.reduce((sum, { width, height }) => sum + (width + 3) * (height + 3), 0)
    near(area / ((BOARD.width + 3) * (BOARD.height + 3)), 1)
  }
})

test('템플릿은_누른_칸부터_채우고_넘친_사진은_칸_없이_놓는다', () => {
  const chosen = boardReducer(emptyBoard, { type: 'useTemplate', templateId: 'photos-9' })
  const partly = boardReducer(chosen, { type: 'add', photos: many(2), firstSlot: 8 })
  assert.deepEqual(partly.photos.map(({ slot }) => slot), [8, 0])
  const more = Array.from({ length: 8 }, (_, i) => ({ id: `m${i}`, aspect: 1 }))
  const full = boardReducer(partly, { type: 'add', photos: more })
  assert.equal(emptySlots(full).length, 0)
  assert.equal(full.photos.filter(({ slot }) => slot === undefined).length, 1)
})

test('템플릿에서_뺀_자리는_다시_빈칸이_되고_되돌리면_템플릿도_돌아온다', () => {
  const start = boardReducer(emptyBoard, { type: 'add', photos: many(9) })
  const framed = boardReducer(start, { type: 'useTemplate', templateId: 'photos-9' })
  const removed = boardReducer(framed, { type: 'remove', ids: ['3'] })
  assert.deepEqual(emptySlots(removed).map(({ index }) => index), [3])
  const filled = boardReducer(removed, { type: 'fill' })
  assert.equal(filled.templateId, null)
  assert.equal(boardReducer(filled, { type: 'undo' }).templateId, 'photos-9')
})
