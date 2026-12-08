import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './fonts.css'
import './index.css'

const sp = new URLSearchParams(window.location.search)
const isStaticHomePreview = window.location.pathname === '/' && sp.get('nb_static') === '1'

if (isStaticHomePreview) {
} else {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
}
