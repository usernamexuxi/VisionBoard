import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BoardPage } from '../features/board/index.ts'
import '../styles/global.css'

const container = document.getElementById('root')
if (!container) throw new Error('#root 요소가 없습니다')
createRoot(container).render(
  <StrictMode>
    <BoardPage />
  </StrictMode>,
)
