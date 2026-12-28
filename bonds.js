;(() => {
  'use strict'
  const $ = (s) => document.querySelector(s)
  const { people, edges, colors } = JSON.parse($('#data').textContent)
  const cast = new Map(people.map((p) => [p.slug, p]))
  const pairs = new Map()
  for (const edge of edges) {
    const key = [edge.from, edge.to].sort().join('/')
    if (!pairs.has(key)) pairs.set(key, [])
    pairs.get(key).push(edge)
  }
  const select = $('.bonds select')
  const chart = $('#chart')
  const dialog = $('dialog')
  const small = matchMedia('(max-width: 740px)')
  const el = (tag, cls, text = '') => {
    const node = document.createElement(tag)
    node.className = cls
    node.textContent = text
    return node
  }
  const prompt = new Option('인물을 선택하세요', '')
  prompt.disabled = true
  select.add(prompt)
  let group
  for (const p of people) {
    if (group?.label !== p.region) {
      group = el('optgroup', '')
      group.label = p.region
      select.append(group)
    }
    group.append(new Option(p.name + ' · ' + p.role, p.slug))
  }
  select.onchange = () => {
    location.hash = select.value ? 'person=' + select.value : ''
  }
  const emotions = Object.keys(colors).filter((kind) => edges.some((e) => e.kind === kind))
  for (const kind of ['', ...emotions]) {
    const link = el('a', 'filter', kind || '인물별')
    link.href = kind ? '#emotion=' + kind : '#'
    link.style.setProperty('--tone', colors[kind] || '#f5cf8c')
    link.dataset.kind = kind
    $('.bonds nav').append(link)
  }
  function portrait(id, center = false) {
    const p = cast.get(id)
    const node = el('a', 'person' + (center ? ' center' : ''))
    if (center) {
      node.href = '../people/' + id + '/'
      node.setAttribute('aria-label', p.name + ' 인물 도감 보기')
    } else {
      node.href = '#person=' + id
      node.setAttribute('aria-label', p.name + ' · ' + p.role + ' 중심으로 보기')
    }
    const img = el('img', '')
    img.alt = ''
    img.src = '../art/' + id + '-card.webp'
    node.append(img, el('strong', '', p.name), el('small', '', p.role + (center ? ' · 도감 ↗' : '')))
    return node
  }
  function story(edge, pair) {
    $('#pair').textContent = cast.get(edge.from).name + ' · ' + cast.get(edge.to).name
    $('#stories').replaceChildren()
    for (const e of [edge, ...pair.filter((other) => other !== edge)]) {
      const row = el('article', '')
      const heading = el('h3', '', cast.get(e.from).name + ' → ' + cast.get(e.to).name)
      const badge = el('b', '', e.kind)
      badge.style.color = colors[e.kind]
      heading.append(badge)
      row.append(heading, el('p', '', e.text))
      if (e.quote) {
        const quote = el('a', 'quote', '“' + e.quote + '”')
        quote.href = '../people/' + e.from + '/#daily'
        quote.append(el('small', '', cast.get(e.from).name + '의 일상 대화 →'))
        row.append(quote)
      }
      if (e.note) row.append(el('p', 'note', '해석 · ' + e.note))
      $('#stories').append(row)
    }
    dialog.showModal()
  }
  function arrows(pair, left, kind = '') {
    const stack = el('div', 'arrows')
    for (const e of pair) {
      if (kind && kind !== e.kind) continue
      const button = el('button', e.from === left ? 'forward' : 'reverse')
      button.setAttribute(
        'aria-label',
        cast.get(e.from).name + ' → ' + cast.get(e.to).name + ' · ' + e.kind + ' 사연 보기',
      )
      button.style.setProperty('--tone', colors[e.kind])
      button.append(el('span', '', e.kind))
      button.onclick = () => story(e, pair)
      stack.append(button)
    }
    return stack
  }
  function byPerson(id) {
    const ties = [...pairs.values()].filter(([e]) => e.from === id || e.to === id)
    $('#summary').textContent = cast.get(id).name + ' · 연결된 인물 ' + ties.length + '명'
    chart.className = 'map'
    const first = el('div', 'wing left'),
      last = el('div', 'wing right')
    const center = portrait(id, true)
    if (small.matches || ties.length === 1) chart.append(center, last)
    else chart.append(first, center, last)
    ties.forEach((pair, i) => {
      const e = pair[0]
      const other = e.from === id ? e.to : e.from
      const left = !small.matches && i < Math.floor(ties.length / 2)
      const line = el('div', 'line')
      const p = portrait(other)
      const a = arrows(pair, left ? other : id)
      if (left) line.append(p, a)
      else line.append(a, p)
      const wing = left ? first : last
      wing.append(line)
    })
  }
  function byEmotion(kind) {
    const matches = [...pairs.values()].filter((pair) => pair.some((e) => e.kind === kind))
    $('#summary').textContent =
      kind + ' · ' + matches.length + '쌍' + (kind === '사랑' || kind === '질투' ? ' (해석)' : '')
    chart.className = 'matches'
    for (const pair of matches) {
      const { from, to } = pair.find((e) => e.kind === kind)
      const row = el('div', 'line')
      row.append(portrait(from), arrows(pair, from, kind), portrait(to))
      chart.append(row)
    }
  }
  function render() {
    const params = new URLSearchParams(location.hash.slice(1))
    const id = cast.has(params.get('person')) ? params.get('person') : people[0].slug
    const kind = emotions.includes(params.get('emotion')) ? params.get('emotion') : ''
    if (dialog.open) dialog.close()
    chart.replaceChildren()
    select.value = kind ? '' : id
    if (!kind) select.dataset.last = id
    for (const link of document.querySelectorAll('.filter')) {
      if (link.dataset.kind === kind) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
      if (!link.dataset.kind) link.href = '#person=' + (select.dataset.last || id)
    }
    if (kind) byEmotion(kind)
    else byPerson(id)
  }
  window.addEventListener('hashchange', () => {
    render()
    window.scrollTo(0, 0)
  })
  small.addEventListener('change', render)
  render()
})()
