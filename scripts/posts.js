document.addEventListener('DOMContentLoaded', async () => {
  const inPages = location.pathname.includes('/pages/');
  const root = inPages ? '../' : '';
  const response = await fetch(`${root}content/posts.json`, { cache: 'no-cache' });
  if (!response.ok) return;

  const data = await response.json();
  const posts = Array.isArray(data.posts) ? data.posts : [];
  const detail = document.querySelector('[data-writing-detail]');
  const homeGrid = document.querySelector('.journal-grid');
  const writingsGrid = document.querySelector('.posts');

  const postTimestamp = post => {
    const value = String(post.date || '').trim();
    const monthFirst = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
    if (monthFirst) {
      const month = Number(monthFirst[1]);
      const day = Number(monthFirst[2]);
      const shortYear = Number(monthFirst[3]);
      const year = shortYear < 100 ? shortYear + (shortYear < 70 ? 2000 : 1900) : shortYear;
      return Date.UTC(year, month - 1, day);
    }

    const timestamp = Date.parse(value);
    return Number.isNaN(timestamp) ? 0 : timestamp;
  };

  const postUrl = post => `${root}pages/writing.html?slug=${encodeURIComponent(post.slug)}`;
  const articleHref = post => (post && post.path) ? `${root}${post.path}` : postUrl(post);

  const appendInlineMarkdown = (container, text) => {
    const formatting = /\[([^\]]+)\]\(([^)]+)\)|\*\*(.+?)\*\*|__(.+?)__|\*([^*\n]+)\*|_([^_\n]+)_|`([^`]+)`/g;
    let cursor = 0;
    let match;

    while ((match = formatting.exec(text))) {
      container.append(document.createTextNode(text.slice(cursor, match.index).replace(/\n/g, ' ')));
      if (match[1]) {
        let destination;
        try {
          const url = new URL(match[2], document.baseURI);
          if (['http:', 'https:', 'mailto:'].includes(url.protocol)) destination = url.href;
        } catch {
          destination = null;
        }
        if (destination) {
          const link = document.createElement('a');
          link.href = destination;
          link.textContent = match[1];
          container.append(link);
        } else {
          container.append(document.createTextNode(match[0]));
        }
      } else if (match[3] || match[4]) {
        const strong = document.createElement('strong');
        strong.textContent = match[3] || match[4];
        container.append(strong);
      } else if (match[5] || match[6]) {
        const emphasis = document.createElement('em');
        emphasis.textContent = match[5] || match[6];
        container.append(emphasis);
      } else {
        const code = document.createElement('code');
        code.textContent = match[7];
        container.append(code);
      }
      cursor = formatting.lastIndex;
    }

    container.append(document.createTextNode(text.slice(cursor).replace(/\n/g, ' ')));
  };

  const renderMarkdown = markdown => {
    const fragment = document.createDocumentFragment();
    const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');
    let index = 0;

    const isBlockStart = line =>
      /^\s{0,3}(?:#{1,6}\s|>\s?|[-*+]\s+|\d+[.)]\s+|---+\s*$)/.test(line);

    while (index < lines.length) {
      if (!lines[index].trim()) {
        index += 1;
        continue;
      }

      const heading = lines[index].match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
      if (heading) {
        const element = document.createElement(`h${Math.min(heading[1].length + 1, 6)}`);
        appendInlineMarkdown(element, heading[2]);
        fragment.append(element);
        index += 1;
        continue;
      }

      if (/^\s{0,3}>/.test(lines[index])) {
        const quoteLines = [];
        while (index < lines.length && /^\s{0,3}>/.test(lines[index])) {
          quoteLines.push(lines[index].replace(/^\s{0,3}>\s?/, ''));
          index += 1;
        }
        const quote = document.createElement('blockquote');
        const paragraph = document.createElement('p');
        appendInlineMarkdown(paragraph, quoteLines.join('\n'));
        quote.append(paragraph);
        fragment.append(quote);
        continue;
      }

      const listMatch = lines[index].match(/^\s{0,3}([-*+])\s+|^\s{0,3}(\d+)[.)]\s+/);
      if (listMatch) {
        const ordered = Boolean(listMatch[2]);
        const list = document.createElement(ordered ? 'ol' : 'ul');
        const itemPattern = ordered ? /^\s{0,3}\d+[.)]\s+/ : /^\s{0,3}[-*+]\s+/;
        while (index < lines.length && itemPattern.test(lines[index])) {
          const item = document.createElement('li');
          appendInlineMarkdown(item, lines[index].replace(itemPattern, ''));
          list.append(item);
          index += 1;
        }
        fragment.append(list);
        continue;
      }

      if (/^\s{0,3}---+\s*$/.test(lines[index])) {
        fragment.append(document.createElement('hr'));
        index += 1;
        continue;
      }

      const paragraphLines = [];
      while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
        paragraphLines.push(lines[index]);
        index += 1;
      }
      if (paragraphLines.length === 0) {
        paragraphLines.push(lines[index]);
        index += 1;
      }
      const paragraph = document.createElement('p');
      appendInlineMarkdown(paragraph, paragraphLines.join('\n'));
      fragment.append(paragraph);
    }

    return fragment;
  };

  const createCard = (post, compact) => {
    const article = document.createElement('article');
    article.className = 'post';

    const imageLink = document.createElement('a');
    imageLink.className = 'post-image';
    imageLink.href = articleHref(post);
    imageLink.style.display = 'block';

    if (post.image) {
      const image = document.createElement('img');
      const positionPortrait = () => {
        if (image.naturalHeight > image.naturalWidth) image.style.objectPosition = 'center top';
      };
      image.addEventListener('load', positionPortrait, { once: true });
      if (typeof post.image === 'string' && post.image) {
        image.src = new URL(post.image, document.baseURI).href;
      }
      image.alt = post.imageAlt || '';
      image.loading = 'lazy';
      if (image.complete) positionPortrait();
      imageLink.append(image);
    }
    article.append(imageLink);

    const meta = document.createElement('div');
    meta.className = 'post-meta mono';
    const category = document.createElement('span');
    category.textContent = post.category || 'Note';
    const date = document.createElement('span');
    date.textContent = post.date || '';
    meta.append(category, date);
    article.append(meta);

    const title = document.createElement(compact ? 'h3' : 'h2');
    title.textContent = post.title || 'Untitled';
    article.append(title);

    const summary = document.createElement('p');
    summary.textContent = post.summary || '';
    article.append(summary);

    const link = document.createElement('a');
    link.className = compact ? 'post-link' : 'read';
    link.href = articleHref(post);
    link.textContent = 'Read more ↗';
    article.append(link);
    return article;
  };

  if (homeGrid) {
    const latestPosts = [...posts].sort((first, second) => postTimestamp(second) - postTimestamp(first));
    homeGrid.replaceChildren(...latestPosts.slice(0, 3).map(post => createCard(post, true)));
  }
  if (writingsGrid) {
    const newestFirst = [...posts].sort((first, second) => postTimestamp(second) - postTimestamp(first));
    writingsGrid.replaceChildren(...newestFirst.map(post => createCard(post, false)));
  }

  if (!detail) return;
  const slug = new URLSearchParams(location.search).get('slug');
  const post = posts.find(entry => entry.slug === slug);
  if (!post) {
    document.querySelector('[data-writing-title]').textContent = 'Writing not found';
    return;
  }

  document.title = `${post.title} — Tarheel Maker`;
  document.querySelector('[data-writing-meta]').textContent = `${post.category || 'Writing'} / ${post.date || ''}`;
  document.querySelector('[data-writing-title]').textContent = post.title;
  document.querySelector('[data-writing-summary]').textContent = post.summary || '';
  const cover = document.querySelector('[data-writing-cover]');
  const coverImage = document.querySelector('[data-writing-image]');
  if (post.image && cover && coverImage) {
    coverImage.src = new URL(post.image, document.baseURI).href;
    coverImage.alt = post.imageAlt || '';
    cover.hidden = false;
  }
  const body = document.querySelector('[data-writing-body]');
  body.replaceChildren(renderMarkdown(post.body));
});
