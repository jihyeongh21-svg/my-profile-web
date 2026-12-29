/*
 * 모든 기능은 "사용자 이벤트 → 상태(state) 변경 → 화면 업데이트(render)" 순서로 동작한다.
 * 이벤트 핸들러는 상태만 바꾸고, DOM은 render 함수에서만 고친다.
 */
'use strict';

// ===== 기준값 =====
const GITHUB_USER = 'jihyeongh21-svg';
const MAX_PROJECTS = 6;
const HEADER_SCROLL_Y = 60;
const TOP_BUTTON_SCROLL_Y = 300;
const REVEAL_THRESHOLD = 0.2;
const REQUEST_TIMEOUT_MS = 10000;
const TYPING_DELAY_MS = 50;
// Formspree에서 받은 주소(https://formspree.io/f/...)를 넣으면 실제로 전송한다. 비어 있으면 데모로 동작한다.
const FORMSPREE_ENDPOINT = '';

// ===== 상태 =====
const state = {
  theme: document.documentElement.dataset.theme,
  menuOpen: false,
  projects: { status: 'loading', items: [], errorMessage: '' }, // loading | success | error | empty
  filter: 'all', // 'all' 또는 언어 이름
  typedLength: 0,
  form: { touched: {}, errors: {}, result: 'idle' }, // idle | sending | success | error
};

// ===== DOM =====
const $ = (selector) => document.querySelector(selector);

const header = $('#header');
const navMenu = $('#nav-menu');
const menuToggle = $('#menu-toggle');
const themeToggle = $('#theme-toggle');
const themeIcon = $('#theme-icon');
const scrollTopButton = $('#scroll-top');
const projectsView = $('#projects-view');
const projectsAnnouncer = $('#projects-announcer');
const form = $('#contact-form');
const formSuccess = $('#form-success');
const submitButton = $('#contact-form button[type="submit"]');

// 태그, 클래스, 글자를 받아 요소를 만든다.
function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

// ===== 1. 다크 모드 =====
function renderTheme() {
  const isDark = state.theme === 'dark';
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.classList.toggle('dark', isDark);
  themeIcon.textContent = isDark ? '☀️' : '🌙';
  themeToggle.setAttribute('aria-pressed', String(isDark));
}

themeToggle.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  // 화면 반영: renderTheme()이 <html>의 dark 클래스를 토글한다.
  try {
    localStorage.setItem('theme', state.theme);
  } catch (error) {
    // 저장이 막힌 환경에서도 화면 전환은 동작해야 한다.
  }
  renderTheme();
});

// ===== 2. 햄버거 메뉴 =====
function renderMenu() {
  navMenu.classList.toggle('active', state.menuOpen);
  header.classList.toggle('is-menu-open', state.menuOpen);
  menuToggle.setAttribute('aria-expanded', String(state.menuOpen));
  menuToggle.setAttribute('aria-label', state.menuOpen ? '메뉴 닫기' : '메뉴 열기');
}

function setMenuOpen(open) {
  state.menuOpen = open;
  renderMenu();
}

menuToggle.addEventListener('click', () => setMenuOpen(!state.menuOpen));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.menuOpen) {
    setMenuOpen(false);
    menuToggle.focus();
  }
});

document.addEventListener('click', (event) => {
  if (state.menuOpen && !header.contains(event.target)) setMenuOpen(false);
});

// 화면이 넓어지면 모바일 메뉴 상태를 초기화한다.
window.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
  if (event.matches) setMenuOpen(false);
});

// ===== 3. 부드러운 스크롤 =====
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const scrollBehavior = () => (reducedMotion.matches ? 'auto' : 'smooth');

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    // 새 탭 열기 같은 조합 키 클릭은 브라우저 기본 동작에 맡긴다.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    const hash = link.getAttribute('href');
    const target = document.querySelector(hash);
    if (!target) return;

    event.preventDefault();
    setMenuOpen(false);
    // 키보드 사용자의 다음 Tab이 이동한 섹션에서 시작하도록 포커스를 옮긴다.
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: scrollBehavior() });
    history.pushState(null, '', hash);
  });
});

// ===== 4. 스크롤 (네비게이션 스타일, 맨 위로 버튼) =====
function renderScroll() {
  header.classList.toggle('is-scrolled', window.scrollY >= HEADER_SCROLL_Y);
  scrollTopButton.classList.toggle('is-visible', window.scrollY >= TOP_BUTTON_SCROLL_Y);
}

window.addEventListener('scroll', renderScroll, { passive: true });

scrollTopButton.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: scrollBehavior() });
});

// ===== 5. 스크롤 애니메이션 =====
function setupReveal() {
  if (!('IntersectionObserver' in window)) return; // .js 클래스가 없으므로 내용이 그대로 보인다.

  document.documentElement.classList.add('js');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-shown');
      observer.unobserve(entry.target);
    });
  }, { threshold: REVEAL_THRESHOLD });

  document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
}

// ===== 타이핑 효과 =====
const typing = $('#typing');
const typingRest = $('#typing-rest');
const typingText = typing.textContent;

// 남은 글자를 투명하게 함께 두어, 타이핑 중에도 문단 높이가 변하지 않게 한다.
function renderTyping() {
  typing.textContent = typingText.slice(0, state.typedLength);
  typingRest.textContent = typingText.slice(state.typedLength);
}

function startTyping() {
  if (reducedMotion.matches) return; // 움직임 줄이기 설정이면 전체 문장을 그대로 둔다.
  renderTyping();
  const timer = setInterval(() => {
    state.typedLength += 1;
    renderTyping();
    if (state.typedLength >= typingText.length) clearInterval(timer);
  }, TYPING_DELAY_MS);
}

// ===== 6. 문의 폼 =====
const validators = {
  name(value) {
    if (!value) return '이름을 입력해 주세요.';
    if (value.length < 2) return '이름은 2자 이상 입력해 주세요.';
    return '';
  },
  email(value) {
    if (!value) return '이메일을 입력해 주세요.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return '올바른 이메일 형식이 아닙니다.';
    return '';
  },
  message(value) {
    if (!value) return '메시지를 입력해 주세요.';
    if (value.length < 10) return '메시지는 10자 이상 입력해 주세요.';
    return '';
  },
};

const fieldNames = Object.keys(validators);

function validateField(name) {
  state.form.errors[name] = validators[name](form.elements[name].value.trim());
}

function renderForm() {
  fieldNames.forEach((name) => {
    const error = state.form.touched[name] ? state.form.errors[name] : '';
    form.elements[name].setAttribute('aria-invalid', String(Boolean(error)));
    $(`#${name}-error`).textContent = error;
  });

  const { result } = state.form;
  const messages = {
    idle: '',
    sending: '보내는 중입니다…',
    success: FORMSPREE_ENDPOINT
      ? '메시지를 보냈습니다.'
      : '입력 내용을 확인했습니다. (데모 폼이라 실제로 전송되지는 않습니다.)',
    error: '전송하지 못했습니다. 잠시 후 다시 시도해 주세요.',
  };
  formSuccess.textContent = messages[result];
  formSuccess.classList.toggle('form__success--error', result === 'error');
  submitButton.disabled = result === 'sending';
}

async function sendForm() {
  if (!FORMSPREE_ENDPOINT) return;
  const response = await fetch(FORMSPREE_ENDPOINT, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new FormData(form),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

// 입력 중에는 이미 검사한 필드만 다시 검사하고, 처음 검사는 포커스가 벗어날 때 한다.
form.addEventListener('input', (event) => {
  const { name } = event.target;
  if (!validators[name]) return;
  if (state.form.result !== 'sending') state.form.result = 'idle';
  validateField(name);
  renderForm();
});

form.addEventListener('focusout', (event) => {
  const { name, value } = event.target;
  if (!validators[name] || !value) return;
  state.form.touched[name] = true;
  validateField(name);
  renderForm();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.form.result === 'sending') return;

  fieldNames.forEach((name) => {
    state.form.touched[name] = true;
    validateField(name);
  });

  const firstInvalid = fieldNames.find((name) => state.form.errors[name]);

  if (firstInvalid) {
    state.form.result = 'idle';
    renderForm();
    form.elements[firstInvalid].focus();
    return;
  }

  state.form.result = 'sending';
  renderForm();

  try {
    await sendForm();
    form.reset();
    state.form = { touched: {}, errors: {}, result: 'success' };
  } catch (error) {
    console.error(error);
    state.form.result = 'error'; // 입력한 내용은 남겨 둔다.
  }
  renderForm();
});

// ===== 7. GitHub API (Projects) =====
function createStatus(message, modifier) {
  const box = createElement('div', `status${modifier ? ` status--${modifier}` : ''}`);
  box.append(createElement('p', '', message));
  return box;
}

// innerHTML에 넣는 외부 데이터는 태그로 해석되지 않게 바꾼다.
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);

const createProjectCard = (repo) => {
  const { name, html_url: url, description, language, stargazers_count: stars, pushed_at: pushedAt } = repo;

  return `
    <li class="card project">
      <h3><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a></h3>
      <p>${escapeHtml(description || '설명이 없습니다.')}</p>
      <div class="project__meta">
        ${language ? `<span>${escapeHtml(language)}</span>` : ''}
        <span>★ ${escapeHtml(stars)}</span>
        <span>${new Date(pushedAt).toLocaleDateString('ko-KR')} 업데이트</span>
      </div>
    </li>`;
};

const getVisibleProjects = (items) => items
  .filter(({ language }) => state.filter === 'all' || language === state.filter)
  .slice(0, MAX_PROJECTS);

function createFilterBar(items) {
  const languages = [...new Set(items.map(({ language }) => language).filter(Boolean))];
  const bar = createElement('div', 'filters');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', '언어별 필터');
  bar.innerHTML = ['all', ...languages].map((language) => `
    <button class="filters__button" type="button" data-filter="${escapeHtml(language)}"
      aria-pressed="${language === state.filter}">${language === 'all' ? '전체' : escapeHtml(language)}</button>`).join('');
  return bar;
}

const projectRenderers = {
  loading() {
    const box = createStatus('프로젝트를 불러오는 중입니다…');
    const spinner = createElement('div', 'spinner');
    spinner.setAttribute('aria-hidden', 'true');
    box.prepend(spinner);
    return box;
  },
  success({ items }) {
    const list = createElement('ul', 'projects');
    list.innerHTML = getVisibleProjects(items).map(createProjectCard).join('');

    const view = document.createDocumentFragment();
    view.append(createFilterBar(items), list);
    return view;
  },
  error({ errorMessage }) {
    const box = createStatus(`프로젝트를 불러올 수 없습니다. ${errorMessage}`, 'error');
    const retry = createElement('button', 'button', '다시 시도');
    retry.type = 'button';
    retry.addEventListener('click', loadProjects);
    box.append(retry);
    return box;
  },
  empty() {
    return createStatus('표시할 프로젝트가 없습니다.');
  },
};

const projectAnnouncements = {
  loading: () => '프로젝트를 불러오는 중입니다.',
  success: ({ items }) => `프로젝트 ${getVisibleProjects(items).length}개를 표시합니다.`,
  error: ({ errorMessage }) => `프로젝트를 불러올 수 없습니다. ${errorMessage}`,
  empty: () => '표시할 프로젝트가 없습니다.',
};

function renderProjects() {
  const { projects } = state;
  projectsView.replaceChildren(projectRenderers[projects.status](projects));
  projectsAnnouncer.textContent = projectAnnouncements[projects.status](projects);
}

function setProjects(status, extra = {}) {
  state.projects = { status, items: [], errorMessage: '', ...extra };
  state.filter = 'all';
  renderProjects();
}

function getHttpErrorMessage(response) {
  const limited = response.status === 429
    || (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0');
  if (limited) return 'GitHub API 호출 제한(시간당 60회)을 초과했습니다. 잠시 후 다시 시도해 주세요.';
  if (response.status === 404) return 'GitHub 사용자를 찾을 수 없습니다.';
  return `서버 응답 오류입니다. (HTTP ${response.status})`;
}

async function loadProjects() {
  setProjects('loading');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const url = `https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=100`;
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      setProjects('error', { errorMessage: getHttpErrorMessage(response) });
      return;
    }

    const repos = await response.json();
    const items = repos.filter((repo) => !repo.fork); // 언어 필터를 적용한 뒤에 6개로 자른다.
    setProjects(items.length ? 'success' : 'empty', { items });
  } catch (error) {
    console.error(error);
    setProjects('error', { errorMessage: '네트워크 연결을 확인한 뒤 다시 시도해 주세요.' });
  } finally {
    clearTimeout(timer);
  }
}

// 버튼은 다시 그릴 때마다 새로 생기므로, 부모에서 한 번만 받는다(이벤트 위임).
projectsView.addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  state.filter = button.dataset.filter;
  renderProjects();
  // 다시 그리면서 사라진 포커스를 선택한 버튼으로 돌려놓는다.
  projectsView.querySelector('[aria-pressed="true"]').focus();
});

// ===== 초기 실행 =====
renderTheme();
renderScroll();
setupReveal();
startTyping();
loadProjects();
