import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [inspectAttr(), react()],
  build: {
    rollupOptions: {
      output: {
        // 拆分第三方依赖与大数据层，避免单个 chunk 超过 500KB，并提升浏览器缓存命中率
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            // 人物/内容数据文本量大且变化少，独立成 chunk 便于缓存
            if (id.includes('/src/data/')) return 'content-data';
            return;
          }
          if (id.includes('framer-motion')) return 'motion';
          if (id.includes('lucide-react')) return 'icons';
          if (id.includes('@radix-ui')) return 'radix';
          if (id.includes('react-dom') || id.includes('/react/')) return 'react';
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
