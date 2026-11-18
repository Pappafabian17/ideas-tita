import { useState } from 'react'
import { createPortal } from 'react-dom'
import PublicSiteView from '../PublicSiteView'

export default function ContentPreview({ content, onClose }) {
  const [width, setWidth] = useState(360)
  const [frameBody, setFrameBody] = useState(null)
  function initialize(event) {
    const frame = event.currentTarget.contentDocument
    if (!frame) return
    frame.documentElement.lang = 'es'
    document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => frame.head.append(node.cloneNode(true)))
    frame.body.style.margin = '0'
    setFrameBody(frame.body)
  }
  return (
    <section className="mt-6 min-w-0" aria-label="Vista previa">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="font-serif text-xl">Vista previa: cambios sin publicar</h2>
        <button type="button" onClick={() => setWidth(360)} aria-pressed={width === 360}>Móvil</button>
        <button type="button" onClick={() => setWidth(1440)} aria-pressed={width === 1440}>Escritorio</button>
        <button type="button" onClick={onClose}>Volver a editar</button>
      </div>
      <p className="mb-3 text-sm">Los enlaces están deshabilitados en esta vista. No se guardan cambios al abrirla.</p>
      <div className="w-full overflow-x-auto border border-lavender-border rounded-xl">
        <iframe title="Vista previa del sitio" sandbox="allow-same-origin" srcDoc="<!doctype html><html lang='es'><head></head><body></body></html>"
          onLoad={initialize} style={{ width, height: 700, border: 0, display: 'block', maxWidth: 'none' }} />
        {frameBody && createPortal(<PublicSiteView content={content} preview />, frameBody)}
      </div>
    </section>
  )
}