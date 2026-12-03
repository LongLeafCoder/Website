document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href]').forEach(link => {
    const target = link.getAttribute('href');
    if (/^(about|contact|writings|working-on)\.html$/.test(target)) link.href = `pages/${target}`;
  });

  document.querySelectorAll('img[src]').forEach(image => {
    const source = image.getAttribute('src');
    if (source && !source.startsWith('http') && source.includes(' ')) {
      image.src = encodeURI(source);
    }
  });
});
