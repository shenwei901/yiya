import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // 端口配置
    port: 3000, // 默认端口
    strictPort: false, // 允许自动切换到其他端口
    host: true, // 允许外部访问
    open: true, // 自动打开浏览器
    
    // 日志配置
    debug: true,
    
    // 优化配置
    optimizeDeps: {
      include: ['react-is'], // 确保react-is依赖被正确解析
      esbuildOptions: {
        target: 'es2020'
      }
    }
  },
  build: {
    // 构建配置
    outDir: 'dist',
    sourcemap: true,
    
    // 优化配置
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-is'],
          recharts: ['recharts']
        }
      }
    }
  },
  resolve: {
    // 解析配置
    alias: {
      '@': '/src'
    },
    extensions: ['.tsx', '.ts', '.jsx', '.js', '.json']
  }
})
