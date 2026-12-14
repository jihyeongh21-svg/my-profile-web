# 하지형 포트폴리오 웹사이트

외부 라이브러리 없이 순수 HTML, CSS, JavaScript로 제작한 반응형 포트폴리오 웹사이트입니다.
"사용자 이벤트 → 상태 변경 → 화면 업데이트" 흐름을 직접 구현하고 이해하는 것을 목표로 합니다.

## 배포 URL

`https://jihyeongh21-svg.github.io/my-profile-web/` (GitHub Pages 설정 후 접속 가능)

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

## 동작 기준값

| 항목 | 기준값 |
|---|---|
| 스크롤 탑 버튼 표시 | 스크롤 300px 이상 |
| 네비게이션 배경 변경 | 스크롤 60px 이상 |
| Intersection Observer threshold | 0.2 |

## 상태 → 렌더링 흐름

| 이벤트 | 상태 | 화면 변화 |
|---|---|---|
| 테마 버튼 클릭 | theme (light / dark) | 전체 색상 변경 |
| 페이지 로드, 재시도 클릭 | loading / success / error / empty | Projects 섹션 렌더링 변경 |
| 폼 입력, 제출 | 필드별 유효성 | 에러·성공 메시지 표시 |

- Projects 섹션은 최근 푸시한 공개 저장소를 최대 6개 보여줍니다 (포크 제외).
- 저장한 테마가 없으면 운영체제의 다크 모드 설정을 따릅니다.
- 문의 폼은 유효성 검사까지만 하며, 메시지를 실제로 전송하지 않습니다.

## 폴더 구조

```
.
├── index.html
├── css/
│   └── style.css
├── js/
│   └── main.js
├── images/
└── README.md
```

## 실행 방법

1. 저장소를 클론합니다.
2. VS Code에서 폴더를 엽니다.
3. Live Server 확장으로 `index.html`을 실행합니다.

## API 제한

GitHub API는 인증 없이 호출하면 시간당 60회로 제한됩니다. 제한을 초과하면 에러 상태 화면이 표시됩니다.

## 스크린샷

| 데스크톱 | 모바일 | 다크 모드 |
|---|---|---|
| ![데스크톱 화면](images/screenshot-desktop.png) | ![모바일 화면](images/screenshot-mobile.png) | ![다크 모드 화면](images/screenshot-dark.png) |
