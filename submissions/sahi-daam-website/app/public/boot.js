// Runs before the app itself. Hides the ready-made opening for people who will land elsewhere or read Urdu,
// and remembers a tap made while the app is still loading, so it is carried out instead of lost.
;(function () {
  var prefs = {}
  try {
    prefs = JSON.parse(localStorage.getItem('sahi-daam:prefs')) || {}
  } catch (e) {}
  var s = history.state
  if (prefs.lang === 'ur' || (s && s.layers && s.layers.length)) document.documentElement.classList.add('boot')
  var WHAT = '#root button, #root a:not([target])'
  var early = (window.sahiDaamEarly = { what: WHAT, index: -1, done: false })
  var keep = function (e, el) {
    if (early.done || !el) return
    e.preventDefault()
    early.index = Array.prototype.indexOf.call(document.querySelectorAll(WHAT), el)
  }
  addEventListener('click', function (e) { keep(e, e.target.closest && e.target.closest(WHAT)) }, true)
  addEventListener('submit', function (e) { keep(e, e.target.querySelector('.btn.main')) }, true)
})()
