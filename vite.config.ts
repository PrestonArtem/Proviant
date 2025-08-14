import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: { // Добавляем или обновляем секцию build
    outDir: 'dist', // Явно указываем, что выходная директория должна быть 'dist'
    emptyOutDir: true, // Очищать выходную директорию перед каждой сборкой
  },
  base: '/', // Устанавливаем базовый путь для приложения, важно для развертывания
}));