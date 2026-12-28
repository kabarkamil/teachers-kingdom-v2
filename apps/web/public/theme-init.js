(function () {
  try {
    var t = localStorage.getItem('tk_theme');
    if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  } catch (e) {}
})();
