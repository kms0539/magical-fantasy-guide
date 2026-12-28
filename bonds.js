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
  const hint = $('.legend span')
  const defaultHint = hint.textContent
  const meanings = {
    사랑: '함께할 앞날까지 그리는 깊은 애정',
    호감: '상대에게 끌려 더 가까워지고 싶은 마음',
    친밀: '마음을 편히 나누는 친근함',
  }
  const across = $('#across')
  const differentRegions = ([e]) => cast.get(e.from).region !== cast.get(e.to).region
  function viewHash(kind, cross) {
    if (kind) return '#emotion=' + kind + (cross ? '&across=1' : '')
    return cross ? '#across=1' : '#person=' + (select.dataset.last || people[0].slug)
  }
  across.onclick = () => {
    const kind = $('.filter[aria-current]')?.dataset.kind || ''
    location.hash = viewHash(kind, across.getAttribute('aria-pressed') !== 'true')
  }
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
    if (chart.classList.contains('matches')) node.append(el('small', 'origin', p.region))
    return node
  }
  function story(edge, pair) {
    $('#pair').textContent = cast.get(edge.from).name + ' · ' + cast.get(edge.to).name
    $('#stories').replaceChildren()
    const epilogue = el('details', 'epilogue')
    epilogue.append(el('summary', '', '이후의 대화 · 스포일러 포함'))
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
      if (e.later) {
        epilogue.append(
          el('h3', '', cast.get(e.from).name + ' · ' + e.later.label),
          el('p', '', '“' + e.later.line + '”'),
        )
      }
      if (e.note) row.append(el('p', 'note', '해석 · ' + e.note))
      $('#stories').append(row)
    }
    if (epilogue.childElementCount > 1) $('#stories').append(epilogue)
    dialog.showModal()
    dialog.scrollTop = 0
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
  function byEmotion(kind, cross) {
    const matches = [...pairs.values()].filter(
      (pair) => (!cross || differentRegions(pair)) && (!kind || pair.some((e) => e.kind === kind)),
    )
    $('#summary').textContent =
      (kind || '지역 간 인연') +
      ' · ' +
      matches.length +
      '쌍' +
      (['사랑', '호감', '질투'].includes(kind) ? ' (해석)' : '')
    chart.className = 'matches'
    if (!matches.length)
      chart.append(
        el('p', '', '이 감정으로 연결된 두 사람은 같은 지역에 있어요. 다른 지역 필터를 해제해 보세요.'),
      )
    for (const pair of matches) {
      const { from, to } = pair.find((e) => !kind || e.kind === kind)
      const row = el('div', 'line')
      row.append(portrait(from), arrows(pair, from, kind), portrait(to))
      chart.append(row)
    }
  }
  function render() {
    const params = new URLSearchParams(location.hash.slice(1))
    const id = cast.has(params.get('person')) ? params.get('person') : people[0].slug
    const kind = emotions.includes(params.get('emotion')) ? params.get('emotion') : ''
    hint.textContent = meanings[kind] ? meanings[kind] + ' · 화살표로 사연 보기' : defaultHint
    if (dialog.open) dialog.close()
    chart.replaceChildren()
    const cross = params.get('across') === '1'
    across.setAttribute('aria-pressed', String(cross))
    select.value = kind || cross ? '' : id
    if (!kind && !cross) select.dataset.last = id
    for (const link of document.querySelectorAll('.filter')) {
      if (link.dataset.kind === kind) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
      if (!link.dataset.kind) link.textContent = cross ? '전체' : '인물별'
      link.href = viewHash(link.dataset.kind, cross)
    }
    if (kind || cross) byEmotion(kind, cross)
    else byPerson(id)
  }
  window.addEventListener('hashchange', () => {
    render()
    window.scrollTo(0, 0)
  })
  small.addEventListener('change', render)
  render()
})()
