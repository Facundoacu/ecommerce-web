import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // react(): entiende JSX (el "HTML" dentro de TypeScript)
  // tailwindcss(): genera solo las clases de Tailwind que realmente usás
  plugins: [react(), tailwindcss()],
})
