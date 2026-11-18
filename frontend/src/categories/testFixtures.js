import defaults from '../../../backend/app/site_content_defaults.json'

export const categoryFixtures = [
  ['budin', 'budin', 'budinLabel', 'carta-budines', 10],
  ['cosa-dulce', 'sweets', 'sweetsLabel', 'cosas-dulces', 20],
].map(([id, key, label, anchor, position]) => {
  const { title, ...texts } = defaults.catalogs[key]
  return { ...texts, id, anchor, name: title, navigationLabel: defaults.brand[label], position, revision: 1 }
})
