# 내일의 집

## 이번에 고친 내용

**로그인**
- 카카오, 네이버, 구글 로그인 버튼을 추가했어요
- 아이디 로그인은 `아이디로 로그인`을 누르면 펼쳐져요

**회원가입**
- 아이디, 닉네임, 비밀번호만 적으면 가입되게 줄였어요
- 조건 질문은 빼고 마이페이지로 옮겼어요
- 카카오, 네이버, 구글로 가입하는 버튼을 추가했어요

**마이페이지**
- 원래 있던 내용은 그대로 두고, 맨 아래에 조건 질문을 추가했어요
- 질문에 답하고 저장하면 내 조건에 반영돼요

## 서비스 소개

1인 자취 청년을 위한 집 찾기 웹서비스 (AIX 팀 프로젝트)

## 실행하기

**윈도우** : `start.bat` 을 두 번 누르면 설치부터 실행까지 한 번에 돼요.

**직접 실행**

```
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

브라우저에서 http://127.0.0.1:8000 을 열어요. 처음 한 번은 `data` 폴더를 읽어서 묶느라 10초쯤 걸리고, 그다음부터는 바로 열려요.
관리자 페이지(/admin/)를 쓰려면 `python manage.py createsuperuser` 로 계정을 만들어요.

## 폴더 = 메뉴

| 폴더 | 화면 | 주소 |
|---|---|---|
| `home` | 홈 | `/` |
| `menu1_listing` | 1 맞춤매물 (일반매물 · 청약주택 · 상세) | `/listing/` |
| `menu2_bill` | 2 한 달 영수증 (예산별 생활지도) | `/bill/` |
| `menu3_town` | 3 동네궁합 (맞는 동네 5곳) | `/town/` |
| `menu4_guide` | 4 자취 가이드 | `/guide/steps/` |
| `menu5_community` | 5 커뮤니티 | `/community/story/` |
| `event_test` | 이벤트 : 동네 찾기 테스트 | `/event/test/` |
| `member` | 회원가입 · 로그인 · 마이페이지 | `/member/mypage/` |
| `board` | 고객센터 (공지 · FAQ · Q&A) | `/board/notice/` |
| `etc` | 약관 · 개인정보 · 데이터출처 | `/etc/data/` |
| `common` | 모든 화면이 같이 쓰는 것 (헤더 · 하단 · 지도 · 이모지) | |
| `data` | **데이터 파일** (설명은 `data/데이터_설명.md`) | |
| `naeil` | 프로젝트 설정 (settings, urls) | |
| `문서` | 메뉴구조도, 삭제 목록 | |

한 메뉴 폴더 안은 모두 같은 모양이에요.

```
menu2_bill/
├─ urls.py                      주소
├─ views.py                     주소마다 어떤 html 을 보여 줄지
├─ templates/bill.html          화면 틀
└─ static/menu2_bill/
   ├─ bill.js                   화면을 그리는 코드
   └─ bill.css                  모양
```

## 고치고 싶을 때

| 고칠 것 | 파일 |
|---|---|
| 메뉴 이름 · 순서 | `common/context_processors.py` 의 `MENU` |
| 헤더 · 하단 | `common/templates/base.html` |
| 홈 글자와 그림 | `home/templates/home.html` |
| 홈 배너 기차의 속도 · 쉬는 시간 | `home/static/home/home.css` 의 `.trn` |
| 버튼 · 카드 · 입력칸의 색, 모서리, 간격 | `common/static/common/css/design.css` 의 맨 위 `:root` (늘 맨 마지막에 불러요) |
| 홈 배너 모형 그림 | `common/static/common/img/model` · 자리는 `home/templates/home_banner.html` |
| 자취 가이드 글 | `menu4_guide/views.py` |
| 오른쪽 이벤트 카드 (기간 · 글자) | `common/static/common/js/dock.js` 의 `EVENT` |
| '무엇이든 물어보세요' 답 (AI 연결 자리) | `common/static/common/js/dock.js` 의 `askA` |
| 커뮤니티 광고 자리 | `menu5_community/static/menu5_community/story.js` 의 `AD0` |
| 커뮤니티 예시 글 · 모임 · 가게 | `menu5_community/static/menu5_community/story.js` 의 `SEED` `MEET` `SHOP` `BUY` |
| 매물 상세의 관리비 · 옵션 예시 | `menu1_listing/static/menu1_listing/detail.js` 의 `regBox` `offers` |
| DB 테이블 | `member/models.py` `menu5_community/models.py` `board/models.py` (고친 뒤 `makemigrations` → `migrate`) |

## 카카오맵 켜기

1. [카카오 개발자 사이트](https://developers.kakao.com)에서 앱을 만들고 **카카오맵 사용 설정을 ON** 으로 바꿔요.
2. 플랫폼 키의 **JavaScript 키** 에서 JavaScript SDK 도메인에 `http://127.0.0.1:8000` 과 `http://localhost:8000` 을 등록해요.
3. `.env.example` 을 복사해 `.env` 로 이름을 바꾸고 `KAKAO_MAP_KEY=` 뒤에 JavaScript 키를 넣어요 (REST API 키가 아니에요).
4. 서버를 껐다 켜면 지도 바탕이 카카오맵으로 바뀌어요. 키가 없거나 틀리면 지금의 직접 그린 지도가 나와요.

## 소셜 로그인 켜기

1. 카카오(developers.kakao.com), 네이버(developers.naver.com), 구글(console.cloud.google.com)에서 앱을 만들고 웹 로그인을 켜요.
2. 돌아오는 주소(Redirect URI · Callback URL)에 아래를 그대로 등록해요. `localhost` 로 열면 `127.0.0.1` 대신 `localhost` 로 등록해야 해요.
   - `http://127.0.0.1:8000/member/social/kakao/callback/`
   - `http://127.0.0.1:8000/member/social/naver/callback/`
   - `http://127.0.0.1:8000/member/social/google/callback/`
3. 카카오는 동의항목에서 닉네임과 카카오계정(이메일)을, 네이버는 제공 정보에서 별명과 연락처 이메일 주소를 켜요. 구글은 따로 켤 것이 없어요.
4. `.env.example` 을 `.env` 로 복사하고 받은 키를 넣은 뒤 서버를 다시 켜요.

키를 비워 두면 그 버튼은 '준비 중' 이라고 나와요. 코드는 `member/social.py` 에 있어요.

## 가입 인증 메일 켜기

1. 인증번호를 보낼 지메일이나 네이버 메일을 하나 정하고 2단계 인증을 켜요.
2. **앱 비밀번호** 를 만들어요. 구글은 `myaccount.google.com/apppasswords`, 네이버는 내정보 > 보안설정 > 2단계 인증 관리에 있어요. 네이버는 메일 환경설정에서 `SMTP 사용` 도 켜야 해요.
3. `.env` 의 `MAIL_ID=` 뒤에 메일 주소, `MAIL_PASSWORD=` 뒤에 앱 비밀번호를 넣고 서버를 껐다 켜요.

비워 두면 메일을 보내지 않고, 서버를 켠 창에 인증번호가 나와요. 코드는 `member/mail.py` 에 있어요.

## 데이터 바꾸기

`data` 폴더의 파일을 **같은 이름, 같은 열 이름**으로 바꿔 넣고 새로고침하면 끝이에요. 파일이 없거나 열 이름이 다르면 화면에 어느 파일의 어느 열인지 나와요.

## 아직 예시인 것

매물 상세의 관리비 · 입주 · 방향 · 옵션 · 중개사별 조건 · AI 요약, 안심번호(0507-0000-0000), 커뮤니티의 기본 글 · 모임 · 가게 · 같이 사기, '무엇이든 물어보세요'의 답. 화면에도 예시라고 적혀 있어요.
