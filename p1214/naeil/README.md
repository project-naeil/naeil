# 내일의 집 (naeil) — 안심 자취 웹서비스

## 실행 방법
```bash
pip install -r requirements.txt
python manage.py migrate          # DB 만들기 (공지사항 · FAQ 예시 글 3개씩 같이 들어감)
python manage.py load_json        # data/통합데이터.json 의 서울 CCTV · 가로등 · 보안등 · 편의점 · 카페 · 세탁소 · 약국 · 미용실
                                  #   + data/지구대파출소_좌표.json 의 경찰서 · 지구대 → DB (약 16만 건, 10초 남짓)
                                  #   경찰서만 다시 넣기 : python manage.py load_json --police-only
                                  #   파일이 다른 곳에 있으면 : python manage.py load_json --path "경로/통합데이터.json"
                                  #   (예전 방식 : python manage.py load_facility  ← data/ 의 편의_*.csv 4개)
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

## [2026-12] 메뉴 구조 변경 (naeil_13)
메인 화면(`home/templates/index.html`)은 그대로 두고, 헤더 메뉴를 4개로 바꿨어요. 메뉴는 `home/context_processors.py` 의 `MENU` 에서 한 번에 관리해요.

| 헤더 메뉴 | 하위 페이지 | 주소 | 파일 |
|---|---|---|---|
| 맞춤매물 | 지도 + 왼쪽 패널(목록 · 매물 요약 팝업) | `/find/listing/` (`?q=신림동`) | `find/templates/listing.html` · `static/js/listing.js` |
| | 매물 상세 | `/find/listing/3/` | `find/templates/detail.html` · `static/js/detail.js` |
| 동네궁합테스트 | 테스트 (나의 하루 6 + 성향 8 + 이건 싫어요 7) | `/recommend/match/` | `recommend/templates/match.html` · `static/js/recommend.js` |
| | 결과 · 자취생활 미리보기 | `/recommend/result/` | `recommend/templates/result.html` · `static/js/recommend.js` |
| 자취 가이드 (새 앱 `guide`) | 계약·입주 체크 · 전세 자가진단 · 피해 대처 | `/guide/checklist/` · `/guide/selfcheck/` · `/guide/damage/` | `guide/templates/*.html` · `static/js/guide.js` |
| 커뮤니티 (새 앱 `community`) | 동네 이야기(예전 동네커뮤니티) · 자취생 공구 · 우리동네 소식 · 서울 동네 가이드 | `/community/story/` 등 | `community/templates/*.html` · `static/js/community.js` |
| 찜 목록 (헤더 하트, 새 앱 `wish`) | 찜한 매물 · 비교함 · 비교 기록 | `/wish/likes/` · `/wish/compare/` · `/wish/history/` | `wish/templates/*.html` · `static/js/wish.js` |

- 공통 계산(매물 예시 12개 · 출근 시간 · 교통비 · 등기 점수 · 테스트 질문) : `static/js/naeil.js`
- 찜 · 비교함 · 비교 기록 · 테스트 답 · 체크리스트 저장 : `static/js/store.js` (지금은 브라우저 localStorage → 나중에 모델로 옮기기)
- 새 화면 공통 스타일 : `static/css/naeil.css`
- 예전 주소는 새 주소로 이동만 해요 : `/find/community/` → `/community/story/`, `/find/guide/` → `/community/seoulguide/`, `/member/likes/` → `/wish/likes/`, `/compare/listing/` → `/wish/compare/`
- 구별 · 동별 비교(`compare` 앱)는 메뉴에서 빠졌지만 메인 화면 링크용으로 남겨 둠
- 매물 상세의 귀갓길 · 생활 편의는 `python manage.py load_json` 으로 DB 를 채우면 `/find/api/nearby/` 의 실제 거리 · 개수로 바뀜
- 새 앱은 모델이 없어서 `migrate` 를 다시 할 필요 없음

## [2026-12] 타깃 변경 : 전국 1인 20·30대 청년 (직장인 · 대학생) (naeil_14)

메인 화면은 디자인 · 순서 그대로 두고 글만 바꿈 (`home/templates/index.html`).
헤더 메뉴는 5개 : 맞춤매물 · **출퇴근 · 통학** · 동네궁합테스트 · 자취 가이드 · 커뮤니티

| 메뉴 | 하위 페이지 | 주소 | 파일 |
|---|---|---|---|
| 맞춤매물 | 전국 지도 · 매물 상세 | /find/listing/ · /find/listing/3/ | find/templates/listing.html · detail.html, static/js/listing.js · detail.js |
| 출퇴근 · 통학 (새 앱 `commute`) | 기준점 찾기 · 통근 동네 · 가성비 동네 · 근처 매물 | /commute/base/ · dong/ · value/ · near/ | commute/templates/commute_○○.html, static/js/commute.js |
| 동네궁합테스트 | 테스트 · 결과 · 미리보기 | /recommend/match/ · result/ | static/js/recommend.js |
| 자취 가이드 | 계약·입주 체크 · 전세 자가진단 · 피해 대처 · **청년 지원** | /guide/… · /guide/youth/ | guide/templates/youth.html |
| 커뮤니티 | 동네 이야기(+ 우리동네 소식) · **학교 · 회사 글** · 자취생 공구 | /community/story/ · board/ · groupbuy/ | static/js/community.js |
| 찜 목록 · 마이페이지 | 찜한 매물 · 비교함 · 비교 기록 / 생활 프로필 | /wish/… · /member/mypage/ | static/js/wish.js |

- **생활 프로필** = 동네궁합테스트 답(`Store.ans`) + 기준점 찾기에서 고친 값(`Store.prof`). 모든 페이지가 `NE.profile()` 로 같은 값을 씀
- **동네궁합테스트 나의 하루 7문항** : 맨 앞 '직장인 / 대학생' 에 따라 회사 ↔ 학교, 야근 ↔ 수업 · 알바 질문으로 바뀜. 고른 회사 · 학교가 있는 지역의 동네만 비교
- **기준점** (업무지구 9 · 대학 8) : `static/js/naeil.js` 의 `PLACES`
- **서울 밖 동네** : data.js 는 서울만 있어서 `naeil.js` 의 `NATION` 에 부산 · 대구 · 대전 예시 동네 7곳 (비슷한 서울 동네 점수를 본뜸) → 전국 데이터를 넣으면 진짜 점수로 바꾸기
- **매물 22개** (서울 15 · 부산 3 · 대구 2 · 대전 2) : `naeil.js` 의 `LISTINGS` (`tags` : 단기 · 셰어)
- **가성비 지수** = (생활만족도 ÷ 한 달 비용) ÷ 60분 안 동네 평균 × 100
- 우리동네 소식 페이지(/community/news/)는 동네 이야기 오른쪽 칸으로 합침 (예전 주소는 그쪽으로 보냄)
- 생활만족도 계산(`weightsOf` · `scoreOf`)은 테스트 결과와 출퇴근 · 통학이 같이 쓰도록 `naeil.js` 로 옮김
- 시간 · 교통비 · 막차 여유는 직선거리로 추정한 예시 → 길찾기 API · 지하철 시간표로 바꾸기
