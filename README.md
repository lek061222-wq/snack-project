# Snack (스낵) — 고급 프로젝트

기업 간식 상품을 한 곳에서 확인하고 관리하는 풀스택 웹 프로젝트입니다. 제공받은 요구사항과 피그마 캡처를 기준으로 제작했습니다.

## 실행 방법 (Windows / VS Code)

1. 압축 파일을 모두 풀고 `snack-project` 폴더를 VS Code에서 엽니다.
2. Node.js 20 이상(22 LTS 권장)이 설치되어 있어야 합니다. 터미널에서 `node -v`로 확인합니다.
3. VS Code 상단 메뉴 **터미널 → 새 터미널**에서 다음 명령을 순서대로 실행합니다.

```bash
npm install
npm run dev
```

4. 브라우저에서 `http://localhost:3000`에 접속합니다. 최초 접속 후 회원가입을 하면 상품 리스트로 이동합니다. 테스트 이메일은 예를 들어 `demo@example.com`, 비밀번호는 `Snack1234`처럼 8자 이상으로 직접 가입하면 됩니다.
5. 서버를 종료하려면 터미널에서 Ctrl+C를 누릅니다.

### npm 설치 없이 바로 실행 (로컬 미리보기)

Node.js만 설치되어 있다면 아래 명령으로 실행할 수 있습니다. Windows에서는 `START-PREVIEW.bat` 파일을 더블 클릭해도 됩니다.

```bash
npm run preview
```

`http://localhost:3000`에 접속합니다. 미리보기는 동일한 React UI와 Node API 코드를 사용하지만, 인터넷 없이 실행할 수 있도록 동봉된 React 16 UMD 빌드로 동작합니다.

## 구성 및 사용 기술

- Next.js App Router (15.x), React 19, JavaScript, CSS
- Node.js 기반 API (Next.js Route Handler 및 로컬 미리보기용 HTTP 서버에서 동일한 로직 공유)
- JSON 파일 저장소: 최초 상품 8개를 `data/seed.json`에서 로드하고 변경 데이터는 `data/store.json`에 저장합니다.
- 비밀번호: 랜덤 salt를 사용한 scrypt 해시. 세션: 서버 측 토큰 해시 저장, HttpOnly 쿠키 인증, 만료 및 로그아웃 처리.
- 디자인: 피그마 캡처에서 추출한 로고·일러스트·상품 사진, 공통 CSS 변수, 미디어 쿼리 기반 반응형.

```
snack-project/
  app/                    Next.js 페이지 및 API 라우팅
  src/snack-ui.mjs         React UI, 화면 이동 및 API 호출
  src/backend.mjs          회원/상품/세션 서버 로직
  public/assets/           제공 이미지에서 추출한 디자인 리소스
  public/styles.css        공통 디자인 및 반응형 CSS
  public/preview.html      로컬 미리보기 HTML
  public/vendor/           로컬 미리보기용 React 라이브러리
  data/seed.json           초기 상품 데이터
  tests/api.test.mjs       백엔드 자동 테스트
  server.mjs               로컬 미리보기 서버
  docs/                    개발 리포트 초안 및 시연/제출 안내
```

## 구현 페이지

| URL | 기능 |
| --- | --- |
| `/` | 랜딩, 로고 홈 이동, 로그인·회원가입 이동 |
| `/signup` | 이메일 및 비밀번호 확인, 중복 이메일 검사, 가입 |
| `/login` | 이메일·비밀번호 인증, 가입 페이지 이동, 별도 네비게이션 없음 |
| `/itemlist` | 상품 4열 카드, 카테고리, 정렬, 더보기, 등록 모달 |
| `/item/{id}` | 상품 상세 정보, 수정·삭제 모달, 등록 모달 |
| `/profile` | 기업명·이름·이메일 표시, 비밀번호 변경 |
| `/cart` | 상세에서 담은 상품의 간단한 세션 내 목록 (참고 기능) |

상품명, 카테고리, 가격, 상품 이미지, 제품 링크를 입력해 상품을 등록/수정할 수 있습니다. 상품 삭제는 확인 모달에서만 실행됩니다. 이미지 파일은 PNG/JPG/WebP/GIF 2MB 이하를 지원합니다. 상품을 등록하면 최신순으로 표시됩니다.
