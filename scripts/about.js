document.addEventListener('DOMContentLoaded', async () => {
  const response = await fetch('../content/about.json', { cache: 'no-cache' });
  if (!response.ok) return;

  const about = await response.json();
  const title = document.querySelector('[data-about-title]');
  const paragraphs = document.querySelector('[data-about-paragraphs]');
  const signature = document.querySelector('[data-about-signature]');
  const portrait = document.querySelector('[data-about-portrait]');
  const gallery = document.querySelector('[data-about-gallery]');

  if (title && typeof about.title === 'string') {
    title.replaceChildren();
    const lines = about.title.split('\n');
    lines.forEach((line, index) => {
      if (index > 0) title.append(document.createElement('br'));
      title.append(document.createTextNode(line));
    });
  }

  if (paragraphs && (Array.isArray(about.paragraphs) || typeof about.paragraphs === 'string')) {
    const aboutParagraphs = typeof about.paragraphs === 'string'
      ? about.paragraphs.split(/\n\s*\n/)
      : about.paragraphs;
    paragraphs.replaceChildren(...aboutParagraphs
      .map(text => typeof text === 'string' ? text : text && text.paragraph)
      .filter(text => String(text || '').trim())
      .map(text => {
        const paragraph = document.createElement('p');
        paragraph.textContent = text;
        return paragraph;
      }));
  }

  if (signature && typeof about.signature === 'string') {
    signature.textContent = about.signature;
  }

  if (portrait) {
    if (typeof about.portrait === 'string' && about.portrait) {
      portrait.src = new URL(about.portrait, document.baseURI).href;
    }
    if (typeof about.portraitAlt === 'string') portrait.alt = about.portraitAlt;
  }

  if (gallery && Array.isArray(about.photos)) {
    gallery.replaceChildren(...about.photos
      .filter(photo => photo && photo.src)
      .map(photo => {
        const figure = document.createElement('figure');
        const image = document.createElement('img');
        image.src = new URL(photo.src, document.baseURI).href;
        image.alt = photo.alt || '';
        image.loading = 'lazy';
        figure.append(image);
        if (photo.caption) {
          const caption = document.createElement('figcaption');
          caption.textContent = photo.caption;
          figure.append(caption);
        }
        return figure;
      }));
  }
});
