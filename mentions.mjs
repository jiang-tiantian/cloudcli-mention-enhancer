export function flatten(tree, parent = '', out = []) {
  for (const node of tree) {
    const directory = node.type === 'directory'
    if (!directory && node.type !== 'file') continue
    const path = parent + node.name + (directory ? '/' : '')
    out.push({name:node.name, path, directory, parent, relativePath:node.path})
    if (directory) flatten(node.children || [], path, out)
  }
  return out
}

export function suggest(items, text) {
  const q = text.replace(/^\.?\//, '')
  const cut = q.lastIndexOf('/') + 1
  const parent = q.slice(0, cut)
  const term = q.slice(cut).toLowerCase()
  const hits = []
  for (const item of items) {
    if ((cut || !term) && item.parent !== parent) continue
    const name = item.name.toLowerCase()
    let score = 0
    if (term && name !== term) {
      if (name.startsWith(term)) score = 1
      else if (name.includes(term)) score = 2
      else {
        let index = -1
        for (const char of term) {
          index = name.indexOf(char, index + 1)
          if (index < 0) break
        }
        if (index < 0) continue
        score = 3
      }
    }
    hits.push({item, score, depth:item.parent.split('/').length})
  }
  return hits.sort((a,b) => a.score-b.score || a.depth-b.depth ||
    b.item.directory-a.item.directory || a.item.path.localeCompare(b.item.path))
    .map(hit => hit.item)
}

export function insert(text, start, cursor, item, browse) {
  const value = browse ? '@' + item.path : item.path + ' '
  return [text.slice(0,start) + value + text.slice(cursor), start + value.length]
}
