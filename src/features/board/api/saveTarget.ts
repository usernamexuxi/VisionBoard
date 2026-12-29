export const FILE_NAME = 'vision-board.png'

interface ClaudeDownloads {
  save(file: { filename: string; data: Blob }): Promise<unknown>
}

declare global {
  interface Window {
    claude?: { use(name: 'downloads'): Promise<ClaudeDownloads | null> }
  }
}

export type SaveImage = (blob: Blob) => Promise<void>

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

/** 이 환경에서 쓸 수 있는 저장 방법. 없으면 null 이고, 화면은 길게 눌러 저장하도록 안내한다. */
export async function findSaveTarget(blob: Blob): Promise<SaveImage | null> {
  if (window.claude) {
    const downloads = await window.claude.use('downloads')
    return downloads && (async (data) => void (await downloads.save({ filename: FILE_NAME, data })))
  }
  // 공유는 HTTPS 에서만 있다. 같은 와이파이의 http 주소로 열면 이 갈래를 타지 않는다
  if (navigator.canShare?.({ files: [toFile(blob)] })) return shareImage
  return matchMedia('(pointer: fine)').matches ? downloadImage : null
}
