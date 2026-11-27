import { createApp } from 'vue'
import App from './App.vue'
import './styles/main.css'
import { installCopyBridge } from './lib/clipboard.js'

installCopyBridge()
createApp(App).mount('#app')
