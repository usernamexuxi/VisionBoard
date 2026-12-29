const FILE_NAME = 'VisionBoard.png'

export interface SaveTarget {
  save: (blob: Blob) => Promise<void>
  hint: string
}

const toFile = (blob: Blob) => new File([blob], FILE_NAME, { type: 'image/png' })

async function shareImage(blob: Blob): Promise<void> {
  try {
    await navigator.share({ files: [toFile(blob)] })
  } catch (error) {
    // 사용자가 공유 창을 닫은 것은 실패가 아니다
    if (error instanceof DOMException && error.name === 'AbortError') return
    throw error
  }
}

async function downloadImage(blob: Blob): Promise<void> {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = FILE_NAME
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}

export function findSaveTarget(blob: Blob): SaveTarget {
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent)
  // iOS 에서 파일로 내려받으면 사진 앱이 아니라 파일 앱에 들어가 배경화면으로 고르기 어렵다
  if (isIos && navigator.canShare?.({ files: [toFile(blob)] })) {
    return { save: shareImage, hint: '다운로드를 누른 뒤 ‘이미지 저장’을 고르면 사진 앱에 들어가요.' }
  }
  return { save: downloadImage, hint: '다운로드가 안 되면 이미지를 길게 눌러 저장해 주세요.' }
}
