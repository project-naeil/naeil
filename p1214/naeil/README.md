# 내일의 집 (naeil) — 안심 자취 웹서비스

## 실행 방법
```bash
pip install -r requirements.txt
python manage.py migrate          # DB 만들기 (공지사항 · FAQ 예시 글 3개씩 같이 들어감)
python manage.py load_facility    # data/ 의 편의점 · 카페 · 세탁소 · 약국 CSV → DB (약 4만 2천 건, 1~2초)
python manage.py createsuperuser  # 관리자 계정 → /admin/ 에서 공지 · FAQ 작성, Q&A 답변
python manage.py runserver
```

## 처음 naeil 프로젝트에서 옮겨 온 것
| 새 메뉴 | 처음 프로젝트 | 파일 |
|---|---|---|
| 🏠 맞춤매물 | 안심점수 지도 (score.html) + 주변 시설 API + Facility DB | `find/templates/listing.html` · `static/js/find.js` · `find/views.py` 의 `nearby` |
| 🏠 동네커뮤니티 | 커뮤니티 + 서울 동네 가이드 | `find/templates/community.html` · `guide.html` |
| ⚖️ 구별비교 | 구 비교 + 안심순위(테마별 1등) + 부동산 바로가기 | `compare/templates/compare_gu.html` · `static/js/compare.js` |
| ⚖️ 동별비교 | 동네 비교 | `compare/templates/compare_dong.html` |
| (링크로 이동) | 동네 성적표 · 구 상세 · 테마 순위 | `compare_dong_view.html` · `compare_gu_view.html` · `compare_theme.html` |
| 🎯 동네궁합테스트 | 맞춤 동네 찾기 (동네 MBTI + 거르기) | `recommend/templates/match.html` · `static/js/recommend.js` |
| 📄 데이터출처 | ETC 출처 + 등급 체계 | `etc/templates/data_source.html` · `static/js/etc.js` |
| 👤 회원가입 | 이메일 포함 회원가입 폼 | `member/forms.py` |
| ⚖️ 매물비교 | (없음) → 준비 중 | `compare/templates/compare_listing.html` |

- 서울 전체 동 예시 점수 · 등급 · 순위 : `static/js/data.js` (처음 프로젝트 script.js 데이터 부분 + data.js)
- 데이터 페이지 공통 스타일 : `static/css/data.css` (처음 프로젝트 common.css + style.css 일부)
- JS 안 페이지 주소는 직접 쓰지 않고 `templates/base.html` 의 `window.URLS` 에서 꺼내 씀
- 카카오 지도는 `.env` 의 `KAKAO_MAP_KEY` 가 있어야 보여요 (없으면 지도 자리에 안내, 나머지 기능은 동작)
  카카오 개발자 사이트 → 내 애플리케이션 → 플랫폼 → Web 에 `http://127.0.0.1:8000` 등록 필요

## API 키 넣는 법
1. `.env` 파일에 `이름=값` 으로 적기 (예: `KAKAO_MAP_KEY=abcd1234`)
2. `naeil/settings.py` 맨 아래 **API 키** 부분에 같은 이름이 있는지 확인 (새 키면 한 줄 추가)
3. views.py 에서 `from django.conf import settings` → `settings.KAKAO_MAP_KEY` 로 사용
   (사용 예시 : `find/views.py` 의 주석)
- `.env` 는 `.gitignore` 에 들어 있어서 깃허브에 안 올라가요. 팀원끼리는 따로 공유하세요.

## 폴더 구조 (앱 하나 = 카테고리 하나, html 은 각 앱 templates/ 안에)
| 앱 | 카테고리 | html (앱/templates/) | 주소 |
|---|---|---|---|
| `home` | 메인 | index.html | `/` |
| `find` | 🏠 동네찾기 | listing.html · community.html | `/find/listing/` · `/find/community/` |
| `compare` | ⚖️ 비교 | compare_listing.html · compare_gu.html · compare_dong.html | `/compare/listing/` · `/compare/gu/` · `/compare/dong/` |
| `recommend` | 🎯 추천 | match.html | `/recommend/match/` |
| `board` | 💬 소통창구 | qna · qview · qwrite · notice · nview · faq · support | `/board/qna/` · `/board/notice/` · `/board/faq/` · `/board/support/` |
| `etc` | 📄 ETC | terms · privacy · data_source | `/etc/terms/` · `/etc/privacy/` · `/etc/data/` |
| `member` | 👤 회원 | login · join · mypage · likes | `/member/login/` · `/member/join/` · `/member/mypage/` · `/member/likes/` |

- `templates/` (프로젝트 바로 아래) : `base.html`(공통 틀) · `sub_base.html`(서브페이지 틀) · `todo.html`(준비 중 박스)
- `static/` : `css/` · `js/` · `images/` · `json/`
- `data/` : 편의시설 CSV 4개 · 출처 (`python manage.py load_facility` 로 DB 에 넣음)

## 자주 고치는 곳
- **메뉴 추가 · 이름 변경** : `home/context_processors.py` 의 `MENU` → 헤더 · 햄버거 메뉴 · 서브탭에 한 번에 반영
- **사이트 색** : `static/css/common.css` 맨 위 `:root` 의 `--main`
- **메인 동네 슬라이드** : 사진 `static/images/dong/` · 동네 문구 `home/templates/index.html` 의 `<article class="ds">` · 넘기기 `static/js/main.js` '1'
- **새 페이지 만들기** : 앱 `views.py` 에 함수 → 같은 앱 `urls.py` 에 path → 앱 `templates/` 에 html (`{% extends 'sub_base.html' %}`)
- **html 파일 이름은 앱끼리 겹치면 안 됨** (예: find 와 compare 둘 다 listing.html 이면 하나만 보임)
