'use strict'
const $ = (selector) => document.querySelector(selector)
const storageKey = 'magical-fantasy-guide/bookmarks-v1'
let saved = new Set()
function readSaved() {
  try {
    saved = new Set(JSON.parse(localStorage.getItem(storageKey) || '[]'))
  } catch {}
}
function updateButtons() {
  document.querySelectorAll('[data-save]').forEach((button) => {
    const on = saved.has(button.dataset.save)
    button.setAttribute('aria-pressed', String(on))
    button.title = on ? '책갈피 해제' : '책갈피에 저장'
  })
  $('#saved-count').textContent = saved.size ? ' ' + saved.size : ''
}
function filter() {
  if (!$('#cards')) return
  const bookmarks = location.hash === '#saved'
  const q = $('#search').value.normalize().trim().toLowerCase()
  const r = $('#region').value
  let count = 0
  for (const item of $('#cards').children) {
    const d = item.dataset
    item.hidden = Boolean(
      (bookmarks && !saved.has(d.key)) || (r && r !== d.region) || !d.search.toLowerCase().includes(q),
    )
    if (!item.hidden) count++
  }
  $('#count').textContent = count
  $('#view').textContent = bookmarks ? '책갈피' : q || r ? '검색 결과' : '전체 인물'
  $('#active').hidden = !(bookmarks || q || r)
  $('#summary').textContent = [
    bookmarks ? '저장한 인물' : '',
    r ? $('#region').selectedOptions[0].text : '',
    q ? '“' + q + '”' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  $('#empty').hidden = count > 0
  $('#empty').textContent =
    bookmarks && !saved.size
      ? '저장한 인물이 없습니다. 인물 카드의 책갈피를 눌러 보세요.'
      : '조건에 맞는 인물이 없습니다. 지역이나 검색어를 바꿔 보세요.'
  document.querySelector('.saved').classList.toggle('current', bookmarks)
  const link = document.querySelector('header nav a')
  if (bookmarks) link.removeAttribute('aria-current')
  else link.setAttribute('aria-current', 'page')
}
function refresh() {
  readSaved()
  updateButtons()
  filter()
}
for (const button of document.querySelectorAll('[data-save]')) {
  button.addEventListener('click', () => {
    const id = button.dataset.save
    if (saved.has(id)) saved.delete(id)
    else saved.add(id)
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]))
    } catch {
      $('.saved').title = '브라우저 저장소를 사용할 수 없어 현재 화면에서만 유지됩니다.'
    }
    updateButtons()
    filter()
  })
}
for (const button of document.querySelectorAll('[data-pose]')) {
  button.addEventListener('click', () => {
    $('#portrait').src = button.dataset.pose
    document
      .querySelectorAll('[data-pose]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
  })
}
if ($('#cards')) {
  const params = new URLSearchParams(location.search)
  $('#region').value = params.get('region') || ''
  if ($('#region').selectedIndex < 0) $('#region').selectedIndex = 0
  $('#search').value = params.get('q') || ''
  function sync() {
    const url = new URL(location.href)
    for (const [key, value] of [
      ['region', $('#region').value],
      ['q', $('#search').value],
    ]) {
      if (value) url.searchParams.set(key, value)
      else url.searchParams.delete(key)
    }
    history.replaceState(null, '', url)
    filter()
  }
  $('#search').addEventListener('input', sync)
  $('#region').addEventListener('change', sync)
  window.addEventListener('hashchange', filter)
}
function showTopicLink() {
  const topics = $('#topics')
  if (topics && location.hash === '#topics') topics.open = true
}
showTopicLink()
window.addEventListener('hashchange', showTopicLink)
window.addEventListener('pageshow', refresh)
window.addEventListener('storage', refresh)
refresh()
