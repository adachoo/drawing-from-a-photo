import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

createApp(App).mount('#app')

// Online version only: works offline after the first visit and can be installed as an app.
// (Not in the single-file build, which is opened from disk.)
if (import.meta.env.MODE === 'production' && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}))
}
