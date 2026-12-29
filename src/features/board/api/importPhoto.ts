/** 31장을 원본 해상도로 들고 있으면 아이폰 메모리가 모자라 탭이 꺼질 수 있어 줄여서 보관한다. */
const MAX_SIDE = 1440
const JPEG_QUALITY = 0.9

export async function decodeImage(blob: Blob): Promise<HTMLImageElement> {
  const image = new Image()
  // 화면에 있는 동안 계속 쓰이므로 주소를 해제하지 않는다. 해제하면 재디코딩 때 그림이 사라진다
  image.src = URL.createObjectURL(blob)
  try {
    await image.decode()
  } catch (error) {
    URL.revokeObjectURL(image.src)
    throw error
  }
  return image
}

export async function shrinkPhoto(file: File): Promise<Blob> {
  const original = await decodeImage(file)
  const { naturalWidth, naturalHeight } = original
  const scale = Math.min(1, MAX_SIDE / Math.max(naturalWidth, naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(naturalHeight * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('캔버스를 만들지 못했습니다')
  // JPEG 에는 투명이 없어, 칠하지 않으면 투명한 부분이 검게 나온다
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(original, 0, 0, canvas.width, canvas.height)
  URL.revokeObjectURL(original.src)
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
  )
  // iOS 는 캔버스 메모리를 늦게 돌려주므로 크기를 0으로 만들어 바로 비운다
  canvas.width = 0
  canvas.height = 0
  if (!blob) throw new Error('사진을 변환하지 못했습니다')
  return blob
}
