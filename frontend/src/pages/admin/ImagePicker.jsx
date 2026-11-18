import { useId, useRef } from 'react'

export default function ImagePicker({ label, file, photo, onChange, disabled }) {
  const id = useId()
  const input = useRef(null)

  return (
    <div className="admin-image-picker">
      <label htmlFor={id}>{label}</label>
      <div className="admin-image-panel">
        {photo && <img src={photo} alt="Vista previa de la imagen" />}
        <div className="admin-image-info">
          <input
            ref={input}
            id={id}
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={disabled}
            onChange={(event) => {
              const selected = event.currentTarget.files?.[0]
              if (selected) onChange(selected)
              event.currentTarget.value = ''
            }}
          />
          <button type="button" className="admin-button admin-primary" aria-describedby={id + '-hint'}
            disabled={disabled} onClick={() => input.current.click()}>
            {file || photo ? 'Cambiar imagen' : 'Elegir imagen'}
          </button>
          <p className="admin-image-name" aria-live="polite">{file?.name || (photo ? 'Imagen guardada' : 'Sin imagen seleccionada')}</p>
          <p id={id + '-hint'} className="admin-hint">JPEG, PNG o WebP · hasta 5 MiB y 25 megapíxeles.</p>
          {file && <button type="button" className="admin-button" disabled={disabled} onClick={() => onChange(null)}>Quitar selección</button>}
        </div>
      </div>
    </div>
  )
}
