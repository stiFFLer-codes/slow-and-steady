// Apply the saved theme before first paint (a classic script, so it runs before the CSS settles).
try {
  var t = (JSON.parse(localStorage.getItem('slowsteady:v1') || '{}').theme) || 'auto';
  if (t !== 'auto') document.documentElement.setAttribute('data-theme', t);
} catch (e) {}
