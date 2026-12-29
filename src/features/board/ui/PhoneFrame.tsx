import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { WallpaperSize } from '../model/types.ts'
import styles from './Board.module.css'

interface Props {
  size: WallpaperSize
  children: ReactNode
}

export function PhoneFrame({ size, children }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    // CSS 컨테이너 단위(cqw·cqh)로 하면 iOS 15 에서 보드가 화면을 넘친다. 지원을 끊을 때까지 직접 잰다
    const fit = () => {
      const width = Math.min(stage.clientWidth, (stage.clientHeight * size.width) / size.height)
      stage.style.setProperty('--phone-width', `${width}px`)
      stage.style.setProperty('--phone-height', `${(width * size.height) / size.width}px`)
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [size])

  return (
    <div ref={stageRef} className={styles.stage}>
      <div className={styles.phone}>{children}</div>
    </div>
  )
}
