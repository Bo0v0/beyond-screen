import App from './App'
import { createSSRApp } from 'vue'
import { store } from '@/store'

export function createApp() {
  const app = createSSRApp(App)
  // 全局注入主题 class：每个页面根节点绑 :class="themeClass" 即可跟随切换
  app.mixin({
    computed: {
      themeClass() {
        return 'theme-' + (store.theme || 'pop')
      }
    }
  })
  return { app }
}
