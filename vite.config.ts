import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5003',
        changeOrigin: true,
      },
      // Umami pasa por aquí para que la medición funcione desde cualquier dispositivo
      // (en el celular "localhost:3000" no existe). En producción, nginx hace lo mismo.
      '/umami': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        xfwd: true, // Envía la IP real del visitante (X-Forwarded-For) para contar visitantes y países
        rewrite: (path) => path.replace(/^\/umami/, ''),
      },
    },
  },
})