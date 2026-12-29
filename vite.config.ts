import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // 하위 경로에 올려도 열리도록 상대 경로로 빌드한다
  base: './',
  // 아이폰 13 미니가 처음 나온 iOS 15 에서도 열려야 한다
  build: { target: ['safari15.4', 'chrome100'] },
  plugins: [react()],
})
