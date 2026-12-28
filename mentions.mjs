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

export function suggest(items, text, pages = []) {
  const q = text.replace(/^\.?\//, '')
  const cut = q.lastIndexOf('/') + 1
  const prefix = q.slice(0, cut)
  const parent = prefix.toLowerCase()
  const exact = cut && items.some(item => item.directory && item.path === prefix)
  const term = q.slice(cut).toLowerCase()
  const limit = 100
  const after = pages.at(-1)
  const hits = []
  const compare = (a,b) => a.score-b.score || a.depth-b.depth ||
    b.item.directory-a.item.directory || a.item.path.localeCompare(b.item.path) ||
    (a.item.path < b.item.path ? -1 : a.item.path > b.item.path ? 1 : 0)
  for (const item of items) {
    if (exact && !item.parent.startsWith(prefix)) continue
    const container = item.parent.toLowerCase()
    if (term ? !container.startsWith(parent) : container !== parent) continue
    // Show immediate children alongside the exact directory match.
    const child = term && (cut ? container === parent + term + '/' :
      container.endsWith('/' + term + '/') || container === term + '/')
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
        if (index < 0 && !child) continue
        score = index < 0 ? 4 : 3
      }
    }
    // Keep one page and a lookahead. Page cursors use the same total ordering.
    const hit = {item, score, depth:item.parent.split('/').length}
    if (after && compare(hit,after) <= 0) continue
    if (hits.length > limit && compare(hit,hits[limit]) >= 0) continue
    let lo = 0, hi = hits.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (compare(hit,hits[mid]) < 0) hi = mid
      else lo = mid + 1
    }
    hits.splice(lo,0,hit)
    if (hits.length > limit + 1) hits.pop()
  }
  const result = hits.slice(0,limit).map(hit => hit.item)
  if (hits.length > limit)
    result.push({path:'下一页 →',pages:[...pages,hits[limit-1]]})
  if (after) result.push({path:'← 上一页',pages:pages.slice(0,-1)})
  return result
}

export function insert(text, start, cursor, item, browse) {
  const value = browse ? '@' + item.path : item.path + ' '
  return [text.slice(0,start) + value + text.slice(cursor), start + value.length]
}
