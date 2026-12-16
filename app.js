const filterButtons = Array.from(document.querySelectorAll('[data-filter]'));
const filterStatus = document.querySelector('#filter-status');
const filterEmpty = document.querySelector('#filter-empty');
let activeFilter = 'all';

function applyFilter(filter) {
  activeFilter = filter;
  const stories = Array.from(document.querySelectorAll('.story'));
  let visibleCount = 0;

  filterButtons.forEach((item) => {
    const isActive = item.dataset.filter === filter;
    item.classList.toggle('is-active', isActive);
    item.setAttribute('aria-pressed', String(isActive));
  });

  stories.forEach((story) => {
    const isVisible = filter === 'all' || story.dataset.category === filter;
    story.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });

  if (filterStatus) {
    filterStatus.textContent = `${visibleCount}개 브리핑 표시 중`;
  }
  if (filterEmpty) {
    filterEmpty.hidden = visibleCount > 0;
  }
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    applyFilter(button.dataset.filter);
  });
});

const checks = Array.from(document.querySelectorAll('.check-row'));
const checkCount = document.querySelector('#check-count');
const checkProgress = document.querySelector('#check-progress');
const checkProgressFill = document.querySelector('#check-progress-fill');

function updateChecklist() {
  const completed = checks.filter(
    (item) => item.getAttribute('aria-checked') === 'true'
  ).length;

  checkCount.textContent = `${completed} / ${checks.length}`;
  checkProgress.setAttribute('aria-valuenow', String(completed));
  checkProgressFill.style.width = `${(completed / checks.length) * 100}%`;
}

checks.forEach((item) => {
  item.addEventListener('click', () => {
    const nextState = item.getAttribute('aria-checked') !== 'true';
    item.setAttribute('aria-checked', String(nextState));
    item.querySelector('.check-state').textContent = nextState
      ? '완료'
      : '확인';
    updateChecklist();
  });
});

const copyButton = document.querySelector('#copy-brief');
const copyLabel = copyButton.textContent.trim();

let currentBriefText = `2026.12.17 미국장·VOE 브리핑
기준: 2026.12.16 09:44~11:04 ET 장중 스냅샷

[시장] 지수별 온도차, 다우는 보합권
- 다우 47,684.17 (-0.06%), S&P 500 6,950.11 (-0.49%), 나스닥 23,135.27 (+0.12%).
- 수요일장은 지수별 움직임이 갈리고 있습니다.

[VOE] 200일선 아래에서 조용한 보합
- VOE 195.79달러 (+0.04%), 당일 범위 194.80~195.92달러.
- 200일선 199.51달러를 약 1.9% 밑돌고, 52주 범위는 176.66~215.35달러입니다.

[금리] 10년물 4.86%, 장중 소폭 상승
- 미국 10년물 국채금리는 4.86%로 전일보다 0.02포인트 올랐습니다.
- 장중 4.85~4.88% 범위에서 움직였습니다.

[점검] VOE 가격 변동, 분배금·보수, 지수·구성, 주요 종목 뉴스를 확인하세요.
- 가격은 전일 대비 2% 이상일 때만 별도 알림 대상입니다.

출처: Yahoo Finance, Vanguard
투자 조언이 아닙니다.`;

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.opacity = '0';
    document.body.append(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (fallbackError) {
      copied = false;
    }

    textarea.remove();
    return copied;
  }
}

copyButton.addEventListener('click', async () => {
  const copied = await copyText(currentBriefText);
  copyButton.textContent = copied ? '복사됨' : '복사 실패';
  copyButton.disabled = true;

  window.setTimeout(() => {
    copyButton.textContent = copyLabel;
    copyButton.disabled = false;
  }, 1800);
});

updateChecklist();

const voeChartRoot = document.querySelector('#voe-chart');
const defaultChartData = {
  start: '2026-09-16',
  end: '2026-12-16',
  closes: [
    201.74, 203.41, 202.2, 202.07, 201.35, 199.97, 199.12, 199.85, 197.54,
    196.99, 195.53, 197.3, 197.99, 199.53, 200.78, 199.07, 201.43, 202.23,
    203.16, 203.96, 203.36, 205.24, 205.77, 204.38, 206.9, 207.52, 209.3,
    208.04, 208.89, 208.62, 208.7, 211.01, 211.09, 212.31, 210.86, 213.73,
    208.24, 206.83, 211.2, 211.2, 212.92, 211.25, 212.13, 210.28, 207.23,
    205.74, 202.56, 199.46, 203.41, 204.88, 206.99, 209.33, 208.26, 208.97,
    210.12, 210.17, 210.51, 208.81, 208.28, 208.27, 202.12, 200.22, 198.43,
    195.71, 195.79,
  ],
};

function createSvgNode(name, attributes = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.entries(attributes).forEach(([key, value]) => {
    node.setAttribute(key, String(value));
  });
  return node;
}

function renderVoeChart(chartData = defaultChartData, latestPrice = 195.79) {
  if (!voeChartRoot || !chartData?.closes?.length) return;

  const width = 280;
  const height = 96;
  const left = 2;
  const right = 278;
  const top = 8;
  const bottom = 84;
  const closes = chartData.closes;
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  const xFor = (index) =>
    left + (index / Math.max(closes.length - 1, 1)) * (right - left);
  const yFor = (value) => bottom - ((value - min) / span) * (bottom - top);
  const points = closes.map((value, index) => ({
    x: xFor(index),
    y: yFor(value),
  }));
  const linePath = points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`
    )
    .join(' ');
  const areaPath = `${linePath} L ${right} ${bottom} L ${left} ${bottom} Z`;
  const svg = createSvgNode('svg', {
    viewBox: `0 0 ${width} ${height}`,
    'aria-hidden': 'true',
    focusable: 'false',
  });
  const defs = createSvgNode('defs');
  const gradient = createSvgNode('linearGradient', {
    id: 'voe-chart-area',
    x1: '0',
    y1: '0',
    x2: '0',
    y2: '1',
  });
  gradient.append(
    createSvgNode('stop', {
      offset: '0%',
      class: 'voe-chart-area-start',
    }),
    createSvgNode('stop', {
      offset: '100%',
      class: 'voe-chart-area-end',
    })
  );
  defs.append(gradient);
  svg.append(defs);

  [18, 44, 70].forEach((y) => {
    svg.append(
      createSvgNode('line', {
        x1: left,
        y1: y,
        x2: right,
        y2: y,
        class: 'voe-chart-grid',
      })
    );
  });

  svg.append(
    createSvgNode('path', {
      d: areaPath,
      fill: 'url(#voe-chart-area)',
    }),
    createSvgNode('path', {
      d: linePath,
      class: 'voe-chart-line',
    }),
    createSvgNode('circle', {
      cx: points.at(-1).x.toFixed(2),
      cy: points.at(-1).y.toFixed(2),
      r: '3.25',
      class: 'voe-chart-dot',
    })
  );

  voeChartRoot.replaceChildren(svg);
  voeChartRoot.setAttribute('role', 'img');
  voeChartRoot.setAttribute(
    'aria-label',
    `${chartData.start}부터 ${chartData.end}까지 VOE 일별 종가 흐름. 최근 값 ${latestPrice.toFixed(2)}달러.`
  );
}

function renderTickers(tickers) {
  const tickerInner = document.querySelector('#ticker-inner');
  if (!tickerInner || !Array.isArray(tickers) || tickers.length === 0) return;

  const fragment = document.createDocumentFragment();
  tickers.forEach((item) => {
    const dirClass = item.isUp ? 'ticker-up' : 'ticker-down';
    const focusClass = item.isFocus ? ' ticker-focus' : '';
    const card = document.createElement('div');
    card.className = `ticker-item ${dirClass}${focusClass}`;

    const name = document.createElement('p');
    name.className = 'ticker-name';
    name.textContent = item.name;

    const value = document.createElement('p');
    value.className = 'ticker-value';
    value.textContent = item.value;

    const delta = document.createElement('p');
    delta.className = `ticker-delta ${item.isUp ? 'up' : 'down'}`;
    delta.textContent = item.delta;

    const time = document.createElement('p');
    time.className = 'ticker-time';
    time.textContent = item.time;

    card.append(name, value, delta, time);
    fragment.append(card);
  });
  tickerInner.replaceChildren(fragment);
}

function renderStories(stories) {
  const briefList = document.querySelector('#brief-list');
  if (!briefList || !Array.isArray(stories) || stories.length === 0) return;

  const fragment = document.createDocumentFragment();
  stories.forEach((story) => {
    const article = document.createElement('article');
    article.className = 'story';
    article.dataset.category = story.category;

    const top = document.createElement('div');
    top.className = 'story-top';

    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = story.tag;

    const time = document.createElement('span');
    time.className = 'story-time';
    time.textContent = story.time;
    top.append(tag, time);

    const h3 = document.createElement('h3');
    h3.textContent = story.title;

    const body = document.createElement('p');
    body.textContent = story.summary;

    const source = document.createElement('p');
    source.className = 'story-source';
    source.textContent = '출처: ';
    (story.sources || []).forEach((src, index) => {
      if (index > 0) source.append(', ');
      const a = document.createElement('a');
      a.href = src.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = src.label;
      source.append(a);
    });

    article.append(top, h3, body, source);
    fragment.append(article);
  });

  briefList.replaceChildren(fragment);
  applyFilter(activeFilter);
}

function applyDashboardData(data) {
  if (!data) return;

  const setText = (selector, text) => {
    const el = document.querySelector(selector);
    if (el && text !== undefined && text !== null) el.textContent = text;
  };

  setText('#session-label', data.sessionLabel);
  setText('#session-time', data.sessionTime);
  setText('#page-kicker', data.kicker);
  setText('#page-deck', data.deck);
  setText('#page-meta', data.meta);
  setText('#footer-copy', data.footerCopy);

  if (data.tickers) renderTickers(data.tickers);
  if (data.stories) renderStories(data.stories);

  if (data.voe) {
    const v = data.voe;
    setText('#voe-price', `$${Number(v.price).toFixed(2)}`);
    const deltaEl = document.querySelector('#voe-delta');
    if (deltaEl) {
      deltaEl.textContent = `${v.isUp ? '▲' : '▼'} ${Math.abs(v.changePct).toFixed(2)}%`;
      deltaEl.classList.toggle('is-down', !v.isUp);
    }
    setText('#voe-asof', v.asof);
    setText('#voe-chart-period', v.chartPeriod);
    setText('#voe-chart-note', v.chartNote);
    setText('#voe-day-range', v.dayRangeText);
    setText('#voe-year-range', v.yearRangeText);
    setText('#voe-ma200', `$${Number(v.ma200).toFixed(2)}`);
    setText('#voe-data-type', v.dataType);

    const maDiffEl = document.querySelector('#voe-ma200-diff');
    if (maDiffEl) {
      maDiffEl.textContent = v.ma200DiffText;
      maDiffEl.classList.toggle('caution', v.ma200DiffPct < 0);
      maDiffEl.classList.toggle('positive', v.ma200DiffPct >= 0);
    }

    const dayMarker = document.querySelector('#voe-day-marker');
    if (dayMarker && v.dayPosPct !== undefined) {
      dayMarker.style.setProperty('--pos', `${v.dayPosPct}%`);
    }
    const yearMarker = document.querySelector('#voe-year-marker');
    if (yearMarker && v.yearPosPct !== undefined) {
      yearMarker.style.setProperty('--pos', `${v.yearPosPct}%`);
    }

    const monthsEl = document.querySelector('#voe-chart-months');
    if (monthsEl && Array.isArray(v.chartMonths)) {
      monthsEl.replaceChildren(
        ...v.chartMonths.map((label) => {
          const span = document.createElement('span');
          span.textContent = label;
          return span;
        })
      );
    }

    setText('#check-price-detail', v.checkPriceDetail);
    renderVoeChart(v.chart, v.price);
  }

  if (data.briefText) {
    currentBriefText = data.briefText;
  }
}

async function loadLatestData() {
  try {
    const response = await fetch('./data.json', { cache: 'no-store' });
    if (!response.ok) return;
    const data = await response.json();
    applyDashboardData(data);
  } catch (error) {
    // Fallback to initial HTML snapshot if data.json is unavailable
  }
}

const newsForm = document.querySelector('#news-form');
const newsTitleInput = document.querySelector('#news-title-input');
const newsUrlInput = document.querySelector('#news-url-input');
const newsError = document.querySelector('#news-error');
const newsList = document.querySelector('#news-list');

function normalizeNewsUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const candidate = /^[a-z][a-z\d+.-]*:/i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const url = new URL(candidate);
    const isHttp = url.protocol === 'http:' || url.protocol === 'https:';
    return isHttp && url.hostname.includes('.') ? url.href : null;
  } catch (error) {
    return null;
  }
}

let attachedNews = [];

function createNewsEmptyState() {
  const empty = document.createElement('li');
  empty.className = 'news-empty';
  empty.textContent = '아직 첨부된 뉴스가 없습니다.';
  return empty;
}

function createNewsRow(item) {
  const row = document.createElement('li');
  row.className = 'news-item';

  const copy = document.createElement('div');
  copy.className = 'news-item-copy';

  const link = document.createElement('a');
  link.className = 'news-link';
  link.href = item.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = item.title;

  const domain = document.createElement('span');
  domain.className = 'news-domain';
  domain.textContent = new URL(item.url).hostname.replace(/^www\./, '');

  const removeButton = document.createElement('button');
  removeButton.className = 'news-remove';
  removeButton.type = 'button';
  removeButton.dataset.newsId = item.id;
  removeButton.textContent = '삭제';
  removeButton.setAttribute('aria-label', `${item.title} 첨부 삭제`);

  copy.append(link, domain);
  row.append(copy, removeButton);
  return row;
}

function renderAttachedNews() {
  if (!newsList) return;
  newsList.replaceChildren();

  if (attachedNews.length === 0) {
    newsList.append(createNewsEmptyState());
    return;
  }

  const fragment = document.createDocumentFragment();
  attachedNews.forEach((item) => {
    fragment.append(createNewsRow(item));
  });
  newsList.append(fragment);
}

if (newsForm && newsTitleInput && newsUrlInput && newsError && newsList) {
  [newsTitleInput, newsUrlInput].forEach((input) => {
    input.addEventListener('input', () => {
      newsError.hidden = true;
    });
  });

  newsForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = newsTitleInput.value.trim();
    const url = normalizeNewsUrl(newsUrlInput.value);

    if (!title || !url) {
      newsError.hidden = false;
      newsTitleInput.focus();
      return;
    }

    attachedNews.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      url,
    });
    attachedNews = attachedNews.slice(0, 20);
    renderAttachedNews();
    newsForm.reset();
    newsError.hidden = true;
    newsTitleInput.focus();
  });

  newsList.addEventListener('click', (event) => {
    const removeButton = event.target.closest('[data-news-id]');
    if (!removeButton) return;

    attachedNews = attachedNews.filter(
      (item) => item.id !== removeButton.dataset.newsId
    );
    renderAttachedNews();
  });

  renderAttachedNews();
}

renderVoeChart();
loadLatestData();
