import { resolveImageUrl } from '../api/client'

export function blockElement(block) {
  const node = document.createElement(block.kind === 'title' ? 'h2' : block.kind === 'heading' ? 'h3' : block.kind === 'photo' ? 'figure' : 'p')
  node.className = 'recipe-block recipe-' + block.kind
  node.dataset.key = block.key
  node.dataset.offset = block.offset || 0
  if (block.kind === 'photo') {
    const image = document.createElement('img'); image.src = resolveImageUrl(block.url); image.alt = block.text
    image.addEventListener('error', () => { image.hidden = true; node.classList.add('photo-unavailable') })
    const caption = document.createElement('figcaption'); caption.textContent = block.text
    const clip = document.createElement('span'); clip.className = 'paper-clip'; clip.setAttribute('aria-hidden', 'true')
    node.append(clip, image, caption)
  } else {
    node.textContent = (block.kind === 'step' ? `${block.index + 1}${block.offset ? ' (continuación)' : ''}. ` : block.kind === 'ingredient' ? '• ' : '') + block.text
  }
  return node
}
