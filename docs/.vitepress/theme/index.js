import DefaultTheme from 'vitepress/theme'
import Flow from './Flow.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('Flow', Flow)
  }
}
