// Logical offsets survive changes to paper width, font metrics and orientation.
export function recipeBlocks(recipe) {
  return [
    { kind: 'title', text: recipe.title, key: 'title' },
    ...(recipe.image_url ? [{ kind: 'photo', url: recipe.image_url, text: recipe.title, key: 'photo' }] : []),
    ...(recipe.description ? [{ kind: 'description', text: recipe.description, key: 'description' }] : []),
    { kind: 'heading', text: 'Ingredientes', key: 'ingredients-heading' },
    ...recipe.ingredients.map((text, index) => ({ kind: 'ingredient', text, index, key: 'ingredient-' + index })),
    { kind: 'heading', text: 'Preparación', key: 'steps-heading' },
    ...recipe.steps.map((text, index) => ({ kind: 'step', text, index, key: 'step-' + index })),
  ]
}

export function paginate(blocks, height, measure) {
  const pages = []; let page = []; let used = 0
  const flush = () => { if (page.length) pages.push(page); page = []; used = 0 }
  for (const [index, original] of blocks.entries()) {
    if (original.kind === 'heading' && page.length && blocks[index + 1]) {
      const next = blocks[index + 1]
      if (used + measure(original) + measure({ ...next, text: next.text.slice(0, 65), offset: 0 }) > height) flush()
    }
    let offset = 0
    let remaining = original.text || ''
    do {
      const block = { ...original, text: remaining, offset }
      const size = measure(block)
      if (used + size <= height) { page.push(block); used += size; break }
      if (original.kind === 'photo' || original.kind === 'heading' || original.kind === 'title') {
        if (page.length) flush()
        page.push(block); used = size
        break
      }
      if (height - used < 65 && page.length) { flush(); continue }
      let low = 0; let high = remaining.length
      while (low < high) {
        const middle = Math.ceil((low + high) / 2)
        if (measure({ ...block, text: remaining.slice(0, middle) }) <= height - used) low = middle
        else high = middle - 1
      }
      if (!low) { if (page.length) { flush(); continue }; low = 1 }
      const space = remaining.lastIndexOf(' ', low)
      const count = space > low / 2 ? space + 1 : low
      page.push({ ...block, text: remaining.slice(0, count) })
      offset += count; remaining = remaining.slice(count)
      flush()
    } while (remaining.length)
  }
  flush()
  return pages.length ? pages : [[]]
}

export function pageForMarker(pages, marker) {
  if (!marker) return 0
  let found = 0
  pages.forEach((page, index) => page.forEach((block) => {
    if (block.key === marker.key && block.offset <= marker.offset) found = index
  }))
  return found
}
