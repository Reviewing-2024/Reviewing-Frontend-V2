# 다크모드 구현 계획 (ThemeToggle 기반)

- 작성일: 2026-12-21
- 대상: `src/components/section/Header.jsx`의 `ThemeToggle` 버튼으로 라이트/다크 전환
- 원칙: 라이브러리 추가 없음, API·백엔드 변경 없음, 기존 SCSS 구조(`style.scss` + 파일별 import) 유지
- 이 문서는 계획만 담고 있으며 코드는 아직 수정하지 않았습니다.

---

## 0. 현재 상태 (코드에서 확인한 사실)

| 항목 | 상태 |
|---|---|
| 토글 동작 | `ThemeToggle.jsx`가 `<html data-theme="light/dark">`를 설정하고 `localStorage.theme`에 저장함 |
| 다크 스타일 | SCSS에 `[data-theme="dark"]` 또는 `prefers-color-scheme` 스타일이 **하나도 없음** → 버튼을 눌러도 화면이 바뀌지 않음 |
| 색상 변수 | `_vars.scss`의 `:root`에 `--white`, `--black`, `--blue`, `--gray*` 등 정의 |
| 변수 사용 | `var(--...)` 약 230회 사용 (`--white` 56회, `--blue` 37회, `--black` 23회 …) |
| 하드코딩 색상 | hex/rgba/white·black 약 130곳 (아래 6단계 표 참고) |
| JSX 인라인 색상 | `CourseCard.jsx` 별 아이콘 `fill="#FDCC0E"` 1곳 (노란 별이라 다크에서도 그대로 사용 가능) |
| 깜빡임 위험 | 테마를 `useEffect`에서 적용하므로 새로고침 시 잠깐 라이트 화면이 보였다가 다크로 바뀜(FOUC) |

### 핵심 문제: 변수 이름이 "용도"가 아니라 "색깔"이다

`--white`가 **배경색**(예: `_common.scss` body 배경, 헤더 버튼 배경)으로도 쓰이고, 파란 버튼 위의 **흰 글씨**(`color: var(--white)` 17곳)로도 쓰입니다.
그래서 다크모드에서 `--white`를 어두운 색으로 단순히 뒤집으면 **파란 버튼의 흰 글씨가 검게 변해 버립니다.**
→ 1단계에서 "용도 기반(semantic) 변수"를 새로 만들고, 그것만 테마별로 바꾸는 방식으로 진행합니다.

---

## 1단계. 용도 기반 색상 변수 설계 (`setting/_vars.scss`)

기존 변수는 **그대로 두고**(다른 곳이 깨지지 않도록) 아래 같은 의미 변수를 추가합니다.

| 새 변수 | 용도 | 라이트 값 (기존 값 재사용) | 다크 값 (예시) |
|---|---|---|---|
| `--color-bg` | 페이지 배경 | `#fff` | `#0F172A` |
| `--color-surface` | 카드, 헤더, 모달 배경 | `#fff` | `#1E293B` |
| `--color-surface-sub` | 아이템 영역 등 보조 배경 (`--white200`) | `#F5F7FA` | `#111827` |
| `--color-text` | 본문 글자 | `#000` | `#E5E7EB` |
| `--color-text-strong` | 제목 (`--black400`) | `#0F172B` | `#F8FAFC` |
| `--color-text-sub` | 보조 글자 (`--gray200`, `--gray300`) | `#62748E` | `#94A3B8` |
| `--color-border` | 테두리 (`--white100`, `--white300`) | `#E2E8F0` | `#334155` |
| `--color-hover` | hover 배경 (`--black300`) | `#f3f4f6` | `#273449` |
| `--color-primary` | 파란 버튼 배경 (흰 글자가 올라감) | `#0066FF` | `#2563EB` |
| `--color-primary-text` | 파란 글자 (활성 탭, 링크 등) | `#0066FF` | `#60A5FA` |
| `--color-primary-soft` | 연파랑 배경 (`--blue100`) | `#DBEAFE` | `#1E3A5F` |
| `--color-on-primary` | 파란 버튼 위 글자 | `#fff` | `#fff` (고정) |
| `--color-danger` / `--color-danger-soft` | 거절, 삭제 (`#E53E3E`, `#FFF5F5` 등) | 기존 값 | 채도 낮춘 값 |
| `--color-overlay` | 모달 뒤 반투명 배경 | `rgba(0,0,0,.5)` 등 | `rgba(0,0,0,.7)` |
| `--shadow` | 카드 그림자 | 기존 값 | 더 어둡거나 없음 |

- 다크 값은 예시이며, 실제 값은 디자인을 보면서 조정합니다.
- 파랑은 "버튼 배경"과 "글자" 용도를 분리했습니다(결정 A). 6단계에서 `color: var(--blue)`는 `--color-primary-text`로, `background: var(--blue)`는 `--color-primary`로 바꿉니다.
- **왜 기존 변수를 바로 고치지 않나요?** `--white`를 바꾸면 사용처 56곳이 한꺼번에 영향을 받아 어디가 깨졌는지 추적하기 어렵습니다. 새 변수로 파일 단위로 옮기면 바꾼 곳만 영향을 받습니다.

## 2단계. 다크 테마 값 블록 추가 (`setting/_vars.scss`)

```scss
:root {
  color-scheme: light;
  --color-bg: #fff;
  /* ... 1단계 라이트 값 ... */
}

[data-theme="dark"] {
  color-scheme: dark;   // 스크롤바, input, select 등 브라우저 기본 UI도 다크로 바뀜
  --color-bg: #0F172A;
  /* ... 1단계 다크 값 ... */
}
```

- 동작 원리: CSS 변수는 상속되므로 `<html>`에 `data-theme="dark"`가 붙는 순간 하위 모든 요소의 `var(--color-*)` 값이 바뀝니다. JS로 스타일을 하나하나 바꿀 필요가 없습니다.

## 3단계. 새로고침 깜빡임(FOUC) 방지 (`index.html`)

현재는 React가 렌더된 뒤 `useEffect`에서 테마를 적용하므로 다크 사용자는 새로고침할 때마다 흰 화면이 번쩍입니다.
`index.html`의 `<head>` 맨 위(다른 스크립트보다 먼저)에 작은 인라인 스크립트를 넣어 **CSS가 그려지기 전에** 테마를 정합니다.

```html
<script>
  (function () {
    try {
      var saved = localStorage.getItem('theme');
      var theme = saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', theme);
    } catch (e) {}
  })();
</script>
```

- 저장된 값이 없으면 OS 설정(`prefers-color-scheme`)을 따릅니다. (OS를 따르지 않고 항상 라이트로 시작하려면 이 부분만 `'light'`로 바꾸면 됩니다 → **결정 필요**)

## 4단계. `ThemeToggle.jsx` 정리

- 초기값을 `localStorage`가 아니라 `document.documentElement.dataset.theme`에서 읽어 3단계 스크립트와 값을 맞춥니다.
- `type="button"`, `aria-label="다크 모드로 전환"`/`"라이트 모드로 전환"`, `aria-pressed` 추가(접근성).
- 버튼에 클래스(`theme-toggle`)를 붙이고 `_header.scss`에서 다른 헤더 버튼과 크기·간격을 맞춥니다.
- 이모지(🌙/☀️)는 OS마다 모양이 달라서, 이미 설치된 `react-icons`의 아이콘(예: `FiMoon`, `FiSun`)으로 교체를 권장합니다. (선택 사항)
- 테마 상태는 이 버튼에서만 쓰므로 Context로 올릴 필요는 없습니다. (과한 리팩터링 방지)

## 5단계. 전역·레이아웃 먼저 적용

화면 면적이 가장 넓은 곳부터 바꾸면 효과를 바로 확인할 수 있습니다.

1. `setting/_common.scss` — body 배경/글자 → `--color-bg`, `--color-text`
2. `section/_layout.scss` — 헤더/메인 영역 배경 → `--color-surface`, `--color-surface-sub`
3. `section/_header.scss` — 로그인 버튼, 유저 메뉴, 드롭다운, 아바타 배경(`#eaf2ff`), 그림자(`#999`)
4. `section/_footer.scss`
5. `setting/_reset.scss` — 스킵 메뉴(`#skip a`)는 의도적으로 반전된 색이라 그대로 두거나 별도 처리

## 6단계. 페이지·컴포넌트별 하드코딩 색상 치환

하드코딩 색상을 1단계 변수로 바꾸고, 기존 `var(--white)` 등도 용도에 맞는 새 변수로 옮깁니다.
사용 빈도가 높은 화면부터 진행합니다.

| 순서 | 파일 | 하드코딩 / 변수 사용 | 비고 |
|---|---|---|---|
| 6-1 | `section/_main.scss` | 17 / 33 | 홈·검색: 배너, 필터 탭, 검색바, 강의 카드, 정렬 드롭다운 |
| 6-2 | `component/_SkeletonCard.scss` | 3 / 0 | 다크에서 밝은 회색 스켈레톤이 튀어 보임 |
| 6-3 | `component/_pagination.scss` | 0 / 4 | 변수만 교체 |
| 6-4 | `section/_detail.scss` | 10 / 35 | 강의 상세, 리뷰 작성 모달, 파일 드롭존 |
| 6-5 | `component/_reviewCard.scss` | 7 / 14 | 리뷰 카드, 좋아요/싫어요 활성 색 |
| 6-6 | `component/_star_ratingInput.scss` | 0 / 0 | 별 색 확인만 |
| 6-7 | `section/_mypage.scss` | 11 / 31 | 상태 배지(검토중/승인/거절) 색 대비 확인 |
| 6-8 | `section/_wish.scss`, `section/_profile.scss` | 2 / 13, 9 / 28 | |
| 6-9 | `component/_reviewDropdown.scss`, `_deleteReviewModal.scss` | 5 / 2, 11 / 1 | |
| 6-10 | `component/_Toast.scss`, `_RecommendModal.scss`, `_ImgModal.scss`, `section/_login.scss` | 5 / 4, 4 / 3, 3 / 0, 2 / 4 | 모달 오버레이는 `--color-overlay` |
| 6-11 | `section/_admin.scss`, `component/_Rejectmodal.scss` | 9 / 21, 14 / 7 | 관리자 화면은 마지막 |

- 한 번에 한두 파일씩 바꾸고, 바꾼 화면을 라이트/다크 둘 다 눈으로 확인한 뒤 다음으로 넘어갑니다.
- 참고: `_reviewCard.scss`의 `.review-card`가 관리자 화면에도 전역으로 적용되므로(분석 보고서 5장), 6-5를 바꾸면 관리자 카드도 함께 확인해야 합니다.

## 7단계. 다크모드에서 그대로 두거나 따로 처리할 것

| 대상 | 처리 |
|---|---|
| 카카오 로그인 버튼 이미지 | 카카오 브랜드 가이드상 색 변경 금지 → 그대로 |
| 별점 노란색(`--yellow`, `#FDCC0E`) | 다크에서도 잘 보이므로 그대로 |
| 헤더 로고 `NavLogo.png`, 배너 `banner.png` | 어두운 배경에서 로고 글자가 안 보이면 다크용 이미지가 필요 → **디자인 확인 필요** |
| 강의 썸네일, 인증 이미지 | 그대로 (필요하면 `filter: brightness(.9)` 정도만) |
| ChannelIO 채팅 위젯 | 외부 위젯이라 SCSS로 제어 불가 → 그대로 |
| 그림자(`box-shadow`) | 다크에서는 그림자가 잘 안 보이므로 테두리(`--color-border`)로 구분하는 방식 고려 |

## 8단계. 테스트 체크리스트

- [ ] 토글 클릭 시 전체 화면이 즉시 전환되는지
- [ ] 새로고침, 다른 페이지 이동 후에도 선택한 테마가 유지되는지
- [ ] 다크 상태로 새로고침할 때 흰 화면 깜빡임이 없는지
- [ ] `localStorage`를 비운 상태에서 OS 다크/라이트 설정을 따르는지(3단계 결정에 따라)
- [ ] 모든 라우트 확인: 홈, 플랫폼/카테고리 필터, 검색, 상세(리뷰 작성 모달), 마이페이지 3개 탭, 관리자, 약관 2개
- [ ] 모달·토스트·드롭다운·스켈레톤·페이지네이션 확인
- [ ] 파란 버튼 위 흰 글씨가 유지되는지 (`color: var(--white)` 17곳)
- [ ] 글자/배경 대비가 4.5:1 이상인지 (Chrome DevTools 대비 검사)
- [ ] 모바일 폭(768px 이하) 확인
- [ ] `npm run build` 성공, 라이트 모드 화면이 기존과 동일한지(회귀 없음)

---

## 진행 전에 결정할 것

1. 처음 방문한 사용자의 기본 테마: **OS 설정을 따를지** / 항상 라이트로 시작할지 (3단계)
2. 다크용 로고·배너 이미지가 필요한지 (7단계)
3. 토글 아이콘을 이모지로 유지할지, `react-icons`로 바꿀지 (4단계)
4. 커밋 단위: 1~5단계(기반 + 레이아웃)를 한 커밋으로 하고, 6단계는 화면 단위로 나눠 커밋하는 것을 권장
