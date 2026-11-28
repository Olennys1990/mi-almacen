import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Solicitar persistencia de almacenamiento al navegador
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().then((persistent) => {
    if (persistent) {
      console.log("Almacenamiento protegido: el navegador no borrará los datos automáticamente.")
    } else {
      console.warn("El navegador podría borrar los datos si se queda sin espacio.")
    }
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)