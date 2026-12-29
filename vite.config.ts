import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // 하위 경로에 올려도 열리도록 상대 경로로 빌드한다
  base: './',
  plugins: [react()],
})
