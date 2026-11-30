const entries = window.AZ_DICTIONARY;
const search = document.querySelector('#dictionary-search');
const results = document.querySelector('#dictionary-results');
const count = document.querySelector('#dictionary-count');
const empty = document.querySelector('#dictionary-empty');
const pagination = document.querySelector('#dictionary-pagination');
const previous = document.querySelector('#dictionary-prev');
const next = document.querySelector('#dictionary-next');
const pageNumber = document.querySelector('#dictionary-page');
const letterBar = document.querySelector('#dictionary-letters');
const pageSize = 24;
let letter = '';
let page = 0;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function definition(sense) {
  const block = element('div', '', 'dictionary-sense');
  block.append(element('span', sense.label, 'dictionary-topic'), element('p', sense.definition));
  return block;
}

function card(entry) {
  const item = element('div', '', 'dictionary-entry');
  const details = element('dd');
  details.append(definition(entry));

  if (entry.example) {
    const example = element('p', '', 'dictionary-example');
    example.append(element('strong', 'Example'), ' ' + entry.example);
    details.append(example);
  }
  if (entry.other?.length) {
    const more = element('details');
    more.append(element('summary', 'More meanings'), ...entry.other.map(definition));
    details.append(more);
  }

  item.append(element('dt', entry.word), details);
  return item;
}

function render() {
  const query = search.value.trim().toLowerCase();
  const matches = entries.filter(entry => entry.word.startsWith(letter) && entry.word.includes(query));
  if (query) {
    matches.sort((a, b) => Number(b.word === query) - Number(a.word === query)
      || Number(b.word.startsWith(query)) - Number(a.word.startsWith(query))
      || a.word.localeCompare(b.word));
  }

  const total = matches.length;
  const pages = Math.ceil(total / pageSize);
  const start = page * pageSize;
  results.replaceChildren(...matches.slice(start, start + pageSize).map(card));
  count.textContent = total
    ? `Showing ${start + 1}–${Math.min(start + pageSize, total)} of ${total.toLocaleString('en')} ${total === 1 ? 'word' : 'words'}`
    : '0 words found';
  empty.hidden = total > 0;
  pagination.hidden = pages <= 1;
  previous.disabled = page === 0;
  next.disabled = page >= pages - 1;
  pageNumber.textContent = `Page ${page + 1} of ${pages}`;
}

const buttons = new Map();
for (const value of ['', ...'abcdefghijklmnopqrstuvwxyz']) {
  const button = element('button', value.toUpperCase() || 'All');
  button.type = 'button';
  button.setAttribute('aria-pressed', String(value === letter));
  button.disabled = value !== '' && !entries.some(entry => entry.word.startsWith(value));
  button.addEventListener('click', () => {
    buttons.get(letter).setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    letter = value;
    search.value = '';
    page = 0;
    render();
  });
  buttons.set(value, button);
  letterBar.append(button);
}

search.addEventListener('input', () => {
  buttons.get(letter).setAttribute('aria-pressed', 'false');
  letter = '';
  buttons.get(letter).setAttribute('aria-pressed', 'true');
  page = 0;
  render();
});

function movePage(change) {
  page += change;
  render();
  count.scrollIntoView({block: 'start'});
  count.tabIndex = -1;
  count.focus({preventScroll: true});
}
previous.addEventListener('click', () => movePage(-1));
next.addEventListener('click', () => movePage(1));
document.querySelector('#dictionary-controls').hidden = false;
render();
