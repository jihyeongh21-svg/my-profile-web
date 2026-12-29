# 하지형 포트폴리오 웹사이트

외부 라이브러리 없이 순수 HTML, CSS, JavaScript로 제작한 반응형 포트폴리오 웹사이트입니다.
"사용자 이벤트 → 상태 변경 → 화면 업데이트" 흐름을 직접 구현하고 이해하는 것을 목표로 합니다.

## 배포 URL

`https://jihyeongh21-svg.github.io/my-profile-web/` (GitHub Pages)

## 사용 기술

- HTML5 (시맨틱 마크업)
- CSS3 (CSS 변수, Flexbox, Grid, 미디어 쿼리)
- JavaScript ES6+ (DOM, Fetch API, async/await, Intersection Observer, localStorage)
- GitHub REST API
- GitHub Pages

## 구현 현황

- [x] 시맨틱 구조 (Hero, About, Skills, Projects, Contact, Footer)
- [x] 모바일 퍼스트 반응형 (768px, 1024px)
- [x] 햄버거 메뉴
- [x] 부드러운 스크롤
- [x] 스크롤 탑 버튼
- [x] 스크롤 시 네비게이션 스타일 변경
- [x] 다크 모드 (로컬스토리지 저장)
- [x] 스크롤 애니메이션
- [x] 문의 폼 유효성 검사
- [x] GitHub API 연동 (로딩, 성공, 에러, 빈 상태)
- [x] 보너스: 언어별 프로젝트 필터
- [x] 보너스: Hero 타이핑 효과
- [x] 보너스: 시스템 다크 모드 감지
- [ ] 보너스: 폼 실제 전송 (Formspree 코드 구현, 주소 설정 필요)

## 파일 구조와 시맨틱 태그

```
.
├── index.html       구조
├── css/
│   └── styles.css   스타일
├── js/
│   └── app.js       동작
├── images/
└── README.md
```

| 파일 | 역할 |
|---|---|
| `images/` | 프로필 이미지, 스크린샷 |
| `index.html` | 페이지 구조와 내용, 첫 화면 전에 테마를 정하는 스크립트 |
| `css/styles.css` | `:root` 변수, 레이아웃, 다크 모드, 반응형 |
| `js/app.js` | 상태, 이벤트 처리, 렌더링, 폼 검증, API 요청 |

| 태그 | 역할 |
|---|---|
| `header` / `nav` | 로고, 섹션 이동 메뉴, 테마·햄버거 버튼 |
| `main` | 페이지의 본문. Hero, About, Skills, Projects, Contact를 담는다 |
| `section` | 제목으로 구분되는 주제 단위 (`aria-labelledby`로 제목과 연결) |
| `article` | About의 소개·목표처럼 따로 읽어도 뜻이 통하는 묶음 |
| `footer` | 저작권 표시와 GitHub 링크 |

## 상태 관리와 렌더링

화면에 영향을 주는 값은 `state` 객체 한곳에 모읍니다. 값이 여러 곳에 흩어지면 어떤 값이 화면을 바꿨는지 추적하기 어렵기 때문입니다.
이벤트 핸들러는 상태를 바꾼 뒤 render 함수를 부르고, render 함수는 상태를 읽어 화면을 고칩니다.
(스크롤 위치는 브라우저의 `window.scrollY`가 이미 가지고 있어 `state`에 복사하지 않고, 스크롤 애니메이션은 Intersection Observer가 클래스를 한 번 붙입니다.)

```js
themeToggle.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark'; // 1. 상태 변경
  // (localStorage 저장 생략)
  renderTheme();                                           // 2. 렌더 호출
});

function renderTheme() {                                   // 3. 상태를 읽어 DOM 갱신
  const isDark = state.theme === 'dark';
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.classList.toggle('dark', isDark);
  themeIcon.textContent = isDark ? '☀️' : '🌙';
  themeToggle.setAttribute('aria-pressed', String(isDark));
}
```

바뀐 상태에 해당하는 render 함수만 호출하므로, 테마를 바꿔도 프로젝트 목록을 다시 그리지 않습니다.

| state 항목 | 담당 | 바꾸는 이벤트 | 렌더 함수 → 화면 변화 |
|---|---|---|---|
| `theme` | light / dark | 테마 버튼 클릭 | `renderTheme` → 색상, 아이콘, `aria-pressed` |
| `menuOpen` | 모바일 메뉴 열림 여부 | 햄버거 클릭, 메뉴 링크 클릭, Esc, 바깥 클릭, 768px 이상으로 확대 | `renderMenu` → 메뉴 표시, X 아이콘, `aria-expanded` |
| `projects` | 요청 상태, 목록, 에러 메시지 | 페이지 로드, 재시도 클릭 | `renderProjects` → Projects 섹션 |
| `form` | 방문한 필드, 에러, 제출 여부 | 입력, 포커스 이동, 제출 | `renderForm` → 에러·성공 메시지 |

## 테마 초기화와 전환

1. `index.html`의 `head` 스크립트가 화면을 그리기 전에 테마를 정합니다. 저장한 값이 있으면 그 값을, 없으면 운영체제의 다크 모드 설정을 따릅니다. 늦게 정하면 색이 깜빡이기 때문입니다.
2. `app.js`는 `<html data-theme>` 값을 읽어 `state.theme`에 넣고, `renderTheme()`으로 버튼 모양을 맞춥니다.
3. 버튼을 누르면 `state.theme`을 뒤집고 `localStorage`에 저장한 뒤 다시 렌더링합니다. 저장이 막힌 환경에서도 전환은 동작합니다.
4. `renderTheme()`은 `<html>`의 `data-theme` 속성을 바꾸고 `classList.toggle`로 `dark` 클래스도 함께 켜고 끕니다. CSS는 `:root.dark, :root[data-theme="dark"]`에서 색상 변수만 바꾸므로, `dark` 클래스만으로도 테마가 전환됩니다.

## 햄버거 메뉴, 스크롤, 맨 위로 버튼

| 동작 | 흐름 |
|---|---|
| 햄버거 | 클릭 → `menuOpen` 반전 → `renderMenu`가 `classList.toggle('active')` |
| 메뉴 링크 | 클릭 → 메뉴 닫기 → 해당 섹션으로 포커스 이동, 부드러운 스크롤 |
| 스크롤 | 60px 이상이면 헤더에 배경, 300px 이상이면 맨 위로 버튼 표시 |
| 맨 위로 | 클릭 → 맨 위로 스크롤 → 스크롤 이벤트가 헤더와 버튼을 원래대로 |

`scroll` 리스너는 `{ passive: true }`로 등록해 스크롤을 막지 않음을 브라우저에 알립니다.
움직임 줄이기 설정을 켠 사용자에게는 부드러운 스크롤을 쓰지 않습니다.
스크롤 애니메이션은 요소가 20% 보이면(threshold 0.2) 한 번만 실행합니다.

| 메뉴 열림 | 스크롤 후 | 폼 에러 |
|---|---|---|
| ![햄버거 메뉴가 열린 화면](images/action-menu.png) | ![헤더 배경과 맨 위로 버튼이 보이는 화면](images/action-scroll.png) | ![폼 에러 메시지 화면](images/action-form.png) |

## 이벤트 등록 방식

**`addEventListener`를 쓰는 이유**: HTML의 `onclick` 속성과 달리 HTML과 JavaScript가 분리되고, 같은 대상에 여러 리스너를 붙일 수 있으며(`document`의 `keydown`·`click` 등), `passive` 같은 옵션을 지정할 수 있습니다.

**이벤트 위임(event delegation)**: 자식 요소마다 리스너를 붙이지 않고 부모에서 `event.target`으로 구분합니다.

- 문의 폼: `input`, `focusout`, `submit`을 `form`에만 등록합니다. 필드가 늘어도 리스너를 추가하지 않고, `validators`에 규칙만 더하면 됩니다. `focus` 대신 `focusout`을 쓰는 것은 `focusout`이 부모로 전파되기 때문입니다.
- 메뉴 바깥 클릭: `document`에서 받아 `header` 안인지 확인합니다.
- 메뉴 링크는 개수가 고정되어 있어 링크마다 직접 등록합니다.
- 유지보수 사례: 테마 버튼의 동작을 바꿀 때는 `app.js`의 리스너만 고치며, `index.html`은 손대지 않습니다.

**중복 등록 제어**

- 고정된 요소의 리스너는 스크립트가 처음 실행될 때 한 번만 등록하며, render 함수 안에서는 등록하지 않습니다.
- 예외인 "다시 시도" 버튼은 에러 화면을 그릴 때마다 **새 버튼**을 만들어 등록합니다. 이전 버튼은 `replaceChildren`으로 화면에서 사라지므로 한 버튼에 리스너가 쌓이지 않습니다.
- Intersection Observer는 요소가 한 번 나타나면 `unobserve`로 감시를 끝냅니다.

## 문의 폼 검증

| 필드 | 필수 | 형식 규칙 | 에러 메시지 |
|---|---|---|---|
| 이름 | O | 2자 이상 | 이름을 입력해 주세요. / 이름은 2자 이상 입력해 주세요. |
| 이메일 | O | `문자@문자.문자`, 공백 불가 | 이메일을 입력해 주세요. / 올바른 이메일 형식이 아닙니다. |
| 메시지 | O | 10자 이상 | 메시지를 입력해 주세요. / 메시지는 10자 이상 입력해 주세요. |

- 앞뒤 공백을 뺀 값으로 검사합니다.
- 값을 입력하고 필드를 벗어나면 처음 검사하고, 그 뒤에는 입력할 때마다 다시 검사합니다. 빈 필드는 제출할 때 검사합니다.
- 에러 문구는 입력 중에 바로 갱신됩니다. 예를 들어 이메일을 고쳐 형식이 맞는 순간 에러가 사라집니다.
- 제출에 실패하면 첫 번째 에러 필드로 포커스를 옮깁니다.
- `js/app.js`의 `FORMSPREE_ENDPOINT`가 비어 있으면 데모로 동작하며 실제로 전송하지 않습니다.
- [Formspree](https://formspree.io)에서 받은 주소를 넣으면 `fetch`로 전송합니다. 전송 중에는 버튼을 막고, 실패하면 입력한 내용을 남긴 채 에러 메시지를 보여줍니다.

## Projects: 비동기 요청

`loadProjects()`의 흐름입니다. 요청은 `try`에서 보내고 `await`로 응답을 기다립니다. 성공은 `success`나 `empty`로, HTTP 실패와 예외(`catch`)는 `error`로 모이며, `finally`에서 타이머를 정리합니다.

1. 상태를 `loading`으로 바꿉니다.
2. `fetch`로 저장소를 요청합니다. 10초가 지나면 `AbortController`로 중단합니다.
3. HTTP 응답이 실패면 상태 코드에 맞는 메시지로 `error`가 됩니다.
4. 성공하면 데이터를 **선별**합니다. `filter`로 포크를 제외하고, 화면에 그릴 때 선택한 언어로 한 번 더 거른 뒤 `slice`로 최대 6개를 남깁니다.
5. 남은 것이 있으면 `success`, 없으면 `empty`가 됩니다. `success`에서는 `map`으로 저장소 데이터를 **카드 요소로 변환**합니다. `createProjectCard`가 저장소 하나를 템플릿 리터럴로 만든 `li.card` HTML(이름 링크, 설명, 언어·별·날짜)로 바꾸고, `join`으로 이어 `ul.projects`의 `innerHTML`에 넣습니다. 외부 데이터는 `escapeHtml`을 거쳐 태그로 해석되지 않게 합니다.
6. 네트워크 오류, 시간 초과처럼 예외가 나면 `catch`에서 `error`가 됩니다.

| 상태 | 전환 기준 | 화면 |
|---|---|---|
| `loading` | 요청 시작 | 스피너와 안내 문구 |
| `success` | 응답 성공, 포크가 아닌 저장소 1개 이상 | 프로젝트 카드 |
| `empty` | 응답 성공, 포크가 아닌 저장소 0개 (정상 결과) | 안내 문구, 재시도 버튼 없음 |
| `error` | HTTP 실패 또는 예외 (결과를 알 수 없음) | 에러 메시지와 "다시 시도" 버튼 |

| 로딩 | 성공 |
|---|---|
| ![로딩 상태](images/state-loading.png) | ![성공 상태](images/state-success.png) |

| 빈 상태 | 에러 (호출 제한 초과) |
|---|---|
| ![빈 상태](images/state-empty.png) | ![에러 상태](images/state-error.png) |

상태별 캡처는 GitHub API 응답을 모의(mock)해 만들었으며, 저장소 이름은 예시입니다.

| 에러 원인 | 메시지 |
|---|---|
| 429, 또는 403이면서 남은 호출 0 | 호출 제한 초과 |
| 404 | 사용자를 찾을 수 없음 |
| 그 외 HTTP 실패 | HTTP 상태 코드 표시 |
| 네트워크 오류, 시간 초과 등 예외 | 네트워크 연결 확인 요청 |

GitHub API는 인증 없이 호출하면 시간당 60회로 제한됩니다.

## 언어별 필터와 타이핑 효과

| 이벤트 | 상태 | 화면 변화 |
|---|---|---|
| 언어 버튼 클릭 | `filter` | `filter()`로 해당 언어만 골라 카드를 다시 렌더링 |
| 일정 시간 경과 (50ms) | `typedLength` | Hero 설명이 한 글자씩 나타남 |

- 필터는 포크를 뺀 전체 저장소에 적용한 뒤 6개를 보여줍니다.
- 필터 버튼은 다시 그릴 때마다 새로 생기므로 부모 요소에서 클릭을 받습니다(이벤트 위임).
- 움직임 줄이기 설정을 켜면 타이핑 없이 전체 문장을 보여줍니다.

## 반응형 레이아웃

기본 스타일은 모바일용이고, 화면이 넓어질 때 `min-width` 미디어 쿼리로 확장합니다(모바일 퍼스트).
좁은 화면은 한 줄 배치만으로 동작해 기본값이 단순해지고, 모바일 기기는 덮어쓰는 규칙 없이 기본 스타일을 그대로 씁니다.
성능 면에서도 모바일 기기가 적용했다가 다시 덮어쓰는 스타일 계산이 줄어듭니다(이 규모의 페이지에서는 차이가 작습니다).
`<meta name="viewport">`가 있어야 모바일에서 기기 너비를 기준으로 적용됩니다.

| 너비 | 메뉴 | About | Skills | Projects |
|---|---|---|---|---|
| 767px 이하 | 햄버거 | 1열 | 1열 | 1열 |
| 768px 이상 | 가로 메뉴 | 2열 | 2열 | 2열 |
| 1024px 이상 | 가로 메뉴 | 2열 | 4열 | 3열 |

Projects는 `repeat(auto-fit, minmax(min(100%, 280px), 1fr))`로 카드 최소 너비 280px를 지키며 열 수를 자동으로 정합니다. 위 표의 Projects 열 수는 그 결과입니다.

예를 들어 360px(휴대전화)에서는 햄버거 메뉴에 카드 1열, 768px(태블릿)에서는 가로 메뉴에 2열, 1280px(노트북)에서는 Skills 4열과 Projects 3열이 됩니다. 기준은 기기의 물리 해상도가 아니라 CSS 픽셀 너비입니다.

**Flexbox와 Grid 선택 기준**

- Flexbox: 한 방향(1차원) 정렬. 내비게이션, 버튼 묶음, 폼, 카드 내부.
- Grid: 열을 맞추는 격자 배치. About, Skills, Projects 카드 목록.
- 차이 사례: 버튼 묶음은 Flexbox의 `flex-wrap`으로 내용 너비에 맞춰 줄을 바꾸고, 프로젝트 카드는 Grid로 개수와 상관없이 같은 너비의 열을 유지합니다.

색상, 글꼴, 글자 크기, 간격 등 반복해서 쓰는 값은 `styles.css`의 `:root` 변수로 관리합니다. 다크 모드는 색상 변수만 바꿉니다.

| 변수 | 사용 위치 |
|---|---|
| `--font-family` | `body` (버튼·입력창은 `font: inherit`으로 상속) |
| `--font-size-sm` | 프로젝트 카드 정보, 폼 에러 메시지 |
| `--font-weight-semibold` | 메뉴 링크, 폼 라벨, 성공 메시지 |
| `--space-md` | 카드 격자 간격, 폼 필드 간격 |
| `--color-primary` | 링크, 버튼, 포커스 테두리, 맨 위로 버튼 |

## DOM 선택과 ES6+ 문법

- 요소는 `querySelector`(`$` 함수)와 `querySelectorAll`로 선택하고, `addEventListener`로 이벤트를 연결합니다.
- 화살표 함수: `$`, `escapeHtml`처럼 짧은 함수를 간결하게 씁니다.
- 구조분해 할당: `const { name, language } = repo;`처럼 필요한 값만 이름을 붙여 꺼냅니다.
- `filter`는 조건에 맞는 항목만 남기고, `map`은 각 항목을 다른 값(카드 HTML)으로 바꾸며, `forEach`는 결과 배열 없이 순회만 합니다.
- `textContent`는 글자를 그대로 넣을 때, `innerHTML`은 카드 HTML을 만들어 넣을 때 씁니다.

## 실행 방법

1. 저장소를 클론합니다.
2. VS Code에서 폴더를 엽니다.
3. Live Server 확장으로 `index.html`을 실행합니다.

## 스크린샷

| 데스크톱 | 모바일 | 다크 모드 |
|---|---|---|
| ![데스크톱 화면](images/screenshot-desktop.png) | ![모바일 화면](images/screenshot-mobile.png) | ![다크 모드 화면](images/screenshot-dark.png) |
