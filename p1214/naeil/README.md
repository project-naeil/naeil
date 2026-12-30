# 내일의 집 (naeil) — 안심 자취 웹서비스

## 페이지별 메뉴 구조

**개발 서버를 실행하면 [첫 화면](http://127.0.0.1:8000/)에 맞춤매물이 바로 열립니다.** [맞춤매물 주소](http://127.0.0.1:8000/find/listing/)도 같은 화면을 사용합니다. `#`이 붙은 주소는 현재 화면에서 내용을 바꾸므로 서버를 다시 호출하지 않습니다.

| 상위 메뉴 | 페이지 | 주소 | 사용자가 할 수 있는 일 |
|---|---|---|---|
| 맞춤매물 | 일반매물 | `/` · `/find/listing/` | 지역·역·매물번호 검색, 전월세·면적·층수 필터, 목록과 위치 비교 |
| 맞춤매물 | 상세 패널 | 목록 또는 지도에서 매물 선택 | 300m·500m·1km 안전 및 생활 편의 그래프, 가격과 옵션, 방문 메모, 비교함 |
| 맞춤매물 | 청약주택 | `/find/apply/` | 기존 청약 공고·공공임대 목록과 상세 조회 |
| 맞춤매물 | 전국 실거래 | `/find/listing/?view=nation` | 전국 경계 지도에서 시도, 시군구, 동 순으로 이동해 거래 이력과 건물 상세 조회 |
| 한 달 영수증 | 주거비 비교 | `/#bill` | 월 예산과 보증금을 바꾸며 환산 월세·관리비·예상 공과금 비교, 영수증 저장 |
| 집 월드컵 | 매물 선택 | `/#cup` | 최대 8개 매물을 두 집씩 비교해 최종 후보를 고르고 이전 선택 확인 |
| 생활맞춤 | 이동 분석 | `/#life` | 출발 매물·목적지·도착 시각·주간 외출 일수로 편도와 월 이동 시간 추정 |
| 생활맞춤 | 미리 살아보기 | `/#room` | 수면·일과·귀가 시각까지 입력한 뒤 시간대별 방의 모습과 체류 시간 확인 |
| 생활맞춤 | 하루 시간표 | `/#day` | 이동·수면·일과를 뺀 여유 시간 계산 |
| 생활맞춤 | 저녁 루틴 | `/#evening` | 네 시간 안에 운동·장보기 등 배치 |
| 생활맞춤 | 집에 있는 시간 | `/#week` | 요일별 출근·야간 근무·재택·휴일을 바꿔 주간 체류 시간 확인 |
| 동네궁합 | 나의 동네궁합 | `/#town` | 프로필로 동네를 자동 추천하고 관심 기준을 0~3개까지 추가해 순위 비교 |
| 동네궁합 | 둘 중 하나 | `/#pairs` | 동네끼리 비교한 뒤 최종 동네와 주요 지표가 비슷한 지역 확인 |
| 동네궁합 | 예산별 생활지도 | `/#value` | 대중교통 60분 이내 동네의 비용·만족도 분포와 예산 안의 상위 후보 확인 |
| 하트 | 관심매물 | `/#saved` | 찜, 방문 기록, 최근 본 집, 영수증, 비교함 |
| 전체 메뉴 | 계정·기존 서비스 | 오른쪽 상단 목록 아이콘 | 회원 이동 기준, 동네 비교, 가이드, 커뮤니티, 기존 찜 목록, 고객센터, 로그인 및 마이페이지 |

**동작과 데이터 범위**

- 첫 화면과 맞춤매물은 `home/templates/index.html`을 공유합니다. 기존 전국 지도는 `find/templates/listing.html`을 사용합니다. 새 앱, 폴더, 테이블은 필요하지 않습니다.
- 일반매물은 활성 `Listing`을 사용합니다. 등록된 집이 없으면 시연용 22건을 지역별로 표시하고 목록에 ‘예시 매물’이라고 씁니다. 전국 실거래는 과거 계약 자료이며 등록 매물과 구분합니다.
- 등록 매물의 주변 시설은 `/find/api/nearby/`에서 조회합니다. 동네궁합은 권역에 월세 자료가 있으면 해당 행정동 자료를 우선하고, 권역 내 자료가 없는 경우 제공 가능한 예시 동네를 표시합니다. 시설 등록 수량은 범죄 발생률이나 안전 보장 수치가 아닙니다.
- 로그인하면 기존 `LifeProfile`의 목적지·예산·재택 일수·도착 시각 등을 초기값으로 반영합니다. 계정의 기준은 `/commute/base/`에서 수정합니다. v4에서 바꾼 필터·관심 조건·찜·방문 메모·영수증은 브라우저별로 저장하고 회원과 비회원을 구분합니다. 기존 찜 목록과 v4 관심매물은 별도입니다.
- 첫 화면은 좌표 기반 개략도이며 매물 이미지는 예시입니다. 이동 시간은 15분에 직선거리 1km당 2.6분을 더한 추정값입니다. 실제 배차는 길찾기 링크에서 별도로 확인합니다.


## 실행 방법
**`start.bat` 을 더블클릭**하면 가상환경(.venv) · 패키지 설치 · DB 준비 · 브라우저 열기까지 한 번에 돼요. (멈추기 : 검은 창에서 Ctrl + C)

직접 실행할 때 (PowerShell)
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver
```

## 2026-12-24 변경 내역
`main` 폴더 구성 위에 `dev` 브랜치(naeil_14)를 합친 다음, `내일의집_기본디자인_화면모음.pdf` 에 맞춰 고쳤어요.

| 화면 | 바뀐 것 | 파일 |
|---|---|---|
| 메인 배너 | 전달받은 시안으로 교체, 조건을 고르면 맞춤매물로 이동 | `home/templates/index.html` · `static/css/main.css` · `static/images/main_banner.webp` |
| 맞춤매물 | 전국 경계 지도(전국 → 시·도 → 시·군·구 → 동 → 가격 핀), 조건 팝업 4개, 안전점수순 목록, 우편번호 찾기 | `find/templates/listing.html` · `static/js/listing.js` · `static/json/korea_sido.json` · `korea_gu.json` · `dong/` |
| 매물 상세 | 보는 기준 탭, 이동수단 선택, 귀갓길 약도 · 점수 원그래프, 계약 전에 한 번 더 | `static/js/detail.js` · `static/js/partner.js` |
| 출퇴근 · 통학 → **생활맞춤** | 이름 변경, 4단계 표시, 이동 조건 + 추천 동네 · 비용 비교, 주소로 찾기 | `commute/` · `static/js/commute.js` |
| 동네궁합 | 집 구하기 질문 6개 + 포기하기 힘든 조건 6개, 조건만 고르기 | `static/js/recommend.js` · `naeil.js` 의 `TASTE` |
| 자취 가이드 | 체크리스트 12개, 내 집 준비 현황, 제휴 · 유료 카드 | `static/js/guide.js` |
| 자동완성 | 학교 · 회사 이름(초성도 됨), 맞춤매물 구 · 동 검색 | `static/js/suggest.js` · `places.js` (학교 100 · 회사 77곳, 대략 좌표) |
| 통근 · 통학 동네 지도 | 추천 동네를 지도에 순위 핀으로 표시, 표와 같이 반응. 2단계 이름이 직장인 · 대학생에 따라 바뀜 | `static/js/dongmap.js` · `store.js` 의 `stepName` |
| 전국 기준 | 모든 지도 · 검색 · 동네 추천이 17개 시·도 3,554개 동 기준. 점수 · 시세 · 매물은 DB 에 넣은 것만 | `static/js/nation.js` · `naeil.js` · `board/migrations/0003_nationwide_faq.py` |
| **기준점 설정 + 통근 동네 → 통근 동네 찾기** | 조건을 고르는 동안 화면 아래 띠에 맞는 동네 수가 계속 보임. 대학생은 통학 동네 찾기, 그 외는 가까운 동네 찾기. '내 동네 후보 N곳 펼쳐보기' 버튼 → 지도 `/commute/dong/` | `commute/` · `static/js/commute.js` · `store.js` 의 `stepName` |
| 마이페이지에 저장 | 회사 · 학교, 이동수단, 하루 이동비, 예산을 회원별로 DB 에 저장 · 불러오기 · 지우기 | `member/models.py` 의 `LifeProfile` · `member/views.py` 의 `life` |
| 하루 이동비 입력 | 이동수단별 하루 금액(원) × 한 달 이동일로 교통비 계산. 비우면 거리로 추정 | `naeil.js` 의 `fare` |
| **가성비 비교 + 근처 매물 → 가성비 매물** | 그래프 · TOP 3 아래 근처 매물 3개, '매물 더보기' 로 6개씩 | `commute.js` 의 `value` · `near` (`/commute/near/` 는 자동 이동) |
| 결과 · 미리보기 → 자취생활 미리보기 | 이름 변경 | `home/context_processors.py` |
| 초록 테두리 선 | 마우스를 올리거나 누를 때 나오던 선을 전체 페이지에서 뺌 | `static/css/common.css` 맨 아래 |
| 실행 | `start.bat` · `.env.example` 추가 | |

- 앱 폴더 · 주소는 `commute` 그대로예요. 화면 이름만 `home/context_processors.py` 의 `MENU` 에서 바꿨어요.
- `static/images/life/` 의 사진 17장은 Nano Banana 3 로 만든 예시 이미지예요. 실제 매물 사진이 아니에요.
- 이동 시간은 직선거리로 추정한 값이에요 (`naeil.js` 의 `trip`). 지도 경계는 통계청 SGIS · vuski/admdongkor (CC BY 4.0) 이고 출처 표시를 지우면 안 돼요.
- 제휴 · 유료 버튼은 안내 창만 열려요. 신청 · 결제 기능은 없어요.

### DB 에 넣을 칸 (수집한 데이터가 아니면 모두 비워 둠)
예시 점수 · 시세 · 시설 수 · 매물 · 글을 모두 지웠어요. 데이터를 넣은 칸만 보이고, 없는 칸은 `-` 또는 '준비하고 있어요' 로 나와요.
코드를 고칠 필요 없이 아래 명령으로 넣으면 바로 화면에 나와요. (서버를 켜 둔 채로 넣고 새로고침)

**0. 이미 들어 있는 데이터** : `data/` 의 작은 파일 5개로 저장소에 같이 올려 둠 (동네데이터 · 시설위치 · 실거래 · 청약 · 청약경쟁률)
`start.bat` 을 켜면 비어 있거나 파일이 새로 바뀐 표에만 알아서 들어가요 (처음 한 번, 1~2분). 직접 다시 넣으려면 `manage.py load_data`.
원본이 바뀌면 zip 그대로 다시 읽어요. 매물 · 회원 · 글은 그대로 남아요.
```powershell
# 안전 · 편의 (3분 안팎)
.\.venv\Scripts\python.exe manage.py load_json "C:\경로\안전_통합데이터_전국.zip" "C:\경로\편의_통합데이터_전국.zip"
# 실거래가 · 교통 · 청약 (4분 안팎). 청약이나 교통만 바뀌었으면 그 zip 하나만 적어도 돼요
.\.venv\Scripts\python.exe manage.py load_home "C:\경로\내일의집_실용성_전국_csv.zip" "C:\경로\교통.zip" "C:\경로\청약데이터_정리.zip" "C:\경로\편의_통합데이터_전국.zip" "C:\경로\안전_통합데이터_전국.zip"
```
- 청약 확률 : `manage.py load_rate "07_청년임대_경쟁률.csv" "08_APT_분양_경쟁률_1순위.csv"` → `data/청약경쟁률_날짜.json` (모집 수 ÷ 신청 수, 시군구 3건 미만이면 시도 전체). 행복주택 · 국민임대는 자료가 없어 "자료 없음"
- 등록 매물 · 실거래 건물(`/find/deal/번호/`) · 청약의 상세는 모두 `find/templates/detail.html` + `static/js/detail.js` 한 화면을 같이 씀
- `안전통계_서울.json` 은 전국 파일과 겹쳐서 읽지 않아요. 지하철역은 교통.zip 의 `전체_도시철도역사정보` 를 써요.
- 실거래가에는 좌표가 없어서 통합데이터의 주소로 찾아요 (`find/geo.py` 의 `AddressBook`). 정확한 주소가 없으면 같은 길의 가까운 건물 위치예요.
- 실거래 · 시세 기준 : 최근 1년, 60㎡ 이하, 갱신 계약 제외, 월세 보증금이 월세의 240배 이하. 월세 계약 5건 미만인 동은 빈 칸.
- 자료가 거의 없는 시군구는 0 이 아니라 빈 칸으로 둬요 (기준 : `load_json.py` 의 `MIN_PER_DONG`).
- 아직 빈 열 : 인구 · 드럭스토어 · 녹지비율 · 관리비 → 숲세권 점수는 안 나옴

### 청약주택 (맞춤매물 > 청약주택, `/find/apply/`)
청약 데이터만 보여요. 접수 상태(D-day)는 볼 때마다 날짜로 다시 계산해요 (`find/apply.py` 의 `status`). 추천 규칙은 `static/js/apply.js` 의 `fit`.
맞춤매물의 실거래 건물과 청약 단지의 주소가 같으면 **청약** 배지가 붙어요. 상단 배너 · 유형별 건물 사진은 Nano Banana 3 로 만든 예시 이미지예요.

**1. 수집한 상가 CSV → 동별 개수** (소상공인시장진흥공단 상가정보 원본 그대로, 행정동별로 세어 줌)
```powershell
.\.venv\Scripts\python.exe manage.py count_dong 편의점 "C:\경로\G20405_편의점.csv"
.\.venv\Scripts\python.exe manage.py count_dong 동물병원 "C:\경로\전국_동물병원.csv"
.\.venv\Scripts\python.exe manage.py count_dong 병원_의원 "C:\경로\전국_병원_5종.csv" "C:\경로\전국_의원_12종.csv"
```
**2. 전처리한 동네 표** : `data_template/동네데이터_양식.csv` 에 값을 채워서 (행정동 3,554개의 코드 · 이름 · 면적은 채워져 있음)
```powershell
.\.venv\Scripts\python.exe manage.py load_dong "data\동네데이터.csv"
```
CSV 대신 **JSON** 도 돼요 (`load_dong` · `load_listing` · `count_dong` · `load_facility` 모두). 열 이름은 CSV 와 똑같이, 한 겹으로 적어요.
```json
[ {"행정동코드": "1111051500", "시도": "서울", "시군구": "종로구", "행정동": "청운효자동", "카페": null} ]
```
pandas 에서는 `df.to_json("동네데이터.json", orient="records", force_ascii=False)`. 값이 없으면 `null`, 예 · 아니요는 `"Y"`/`"N"` 이나 `true`/`false`.
빈 칸은 '값 없음' 이고 0 은 '0개' 예요. 열을 나눠서 여러 번 넣어도 되고, 필요한 열만 있어도 돼요.

**3. 매물** : `data_template/매물_양식.csv` 를 채워서 (예 · 아니요 칸은 Y / N)
```powershell
.\.venv\Scripts\python.exe manage.py load_listing "data\매물.csv" --clear
```

| 점수 | 필요한 열 (모두 있어야 계산) |
|---|---|
| 안심 귀가 | CCTV · 지구대거리_m (가로등_보안등은 자료가 있는 시군구가 적어 점수에서 뺌) |
| 슬세권 | 편의점 · 카페 · 세탁소 |
| 뷰티 | 미용실 · 네일샵 (드럭스토어는 자료가 없어 점수에서 뺌) |
| 역세권 | 역까지거리_m · 지하철역수 · 버스정류장 |
| 가성비 | 월세중간값_만원 + 슬세권 · 역세권 점수 (전세는 거래가 적은 동이 많아 뺌) |
| 자기관리 / 숲세권 / 반려동물 | 헬스장 · 병원_의원 · 공원 / 공원 · 녹지비율_퍼센트 / 동물병원 · 펫샵 · 공원 |

점수 · 등급 · 순위는 **전국 행정동**끼리 비교해요 (전국 평균이 50점). 거리와 밀도는 도시와 시골 차이가 너무 커서 로그로 줄인 다음 계산해요.
직접 계산한 점수가 있으면 `점수_…` 열에 0~100 으로 넣으면 그 값을 그대로 써요. 계산식은 `static/js/data.js` 의 `RECIPE`.
게시글 · 공구 · 소식은 `/admin/` 에서 넣어요 (`community/models.py`). 지하철 막차는 `naeil.js` 의 `LAST` 에 시간표를 넣으면 나와요.

## 시설 데이터 · 관리자
```powershell
python manage.py load_data        # data/ 의 시설 위치 · 동네 데이터 → DB
python manage.py createsuperuser  # 관리자 계정 → /admin/
```

## 처음 naeil 프로젝트에서 옮겨 온 것
| 새 메뉴 | 처음 프로젝트 | 파일 |
|---|---|---|
| 🏠 맞춤매물 | 안심점수 지도 (score.html) + 주변 시설 API + Facility DB | `find/templates/listing.html` · `static/js/find.js` · `find/views.py` 의 `nearby` |
| 🏠 동네커뮤니티 | 커뮤니티 + 전국 동네 가이드 | `find/templates/community.html` · `guide.html` |
| ⚖️ 구별비교 | 구 비교 + 안심순위(테마별 1등) + 부동산 바로가기 | `compare/templates/compare_gu.html` · `static/js/compare.js` |
| ⚖️ 동별비교 | 동네 비교 | `compare/templates/compare_dong.html` |
| (링크로 이동) | 동네 성적표 · 구 상세 · 테마 순위 | `compare_dong_view.html` · `compare_gu_view.html` · `compare_theme.html` |
| 🎯 동네궁합 | 맞춤 동네 찾기 (동네 MBTI + 거르기) | `recommend/templates/match.html` · `static/js/recommend.js` |
| 📄 데이터출처 | ETC 출처 + 등급 체계 | `etc/templates/data_source.html` · `static/js/etc.js` |
| 👤 회원가입 | 이메일 포함 회원가입 폼 | `member/forms.py` |
| ⚖️ 매물비교 | (없음) → 준비 중 | `compare/templates/compare_listing.html` |

- 전국 동 점수 · 등급 · 순위 : `static/js/data.js` (처음 프로젝트 script.js 데이터 부분 + data.js)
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
| `home` | 맞춤매물 홈 | index.html | `/` · `/find/listing/` |
| `find` | 전국 실거래 · 청약 | listing.html · apply.html | `/find/listing/?view=nation` · `/find/apply/` |
| `compare` | ⚖️ 비교 | compare_listing.html · compare_gu.html · compare_dong.html | `/compare/listing/` · `/compare/gu/` · `/compare/dong/` |
| `recommend` | 🎯 추천 | match.html | `/recommend/match/` |
| `board` | 💬 소통창구 | qna · qview · qwrite · notice · nview · faq · support | `/board/qna/` · `/board/notice/` · `/board/faq/` · `/board/support/` |
| `etc` | 📄 ETC | terms · privacy · data_source | `/etc/terms/` · `/etc/privacy/` · `/etc/data/` |
| `member` | 👤 회원 | login · join · mypage · likes | `/member/login/` · `/member/join/` · `/member/mypage/` · `/member/likes/` |

- `templates/` (프로젝트 바로 아래) : `base.html`(공통 틀) · `sub_base.html`(서브페이지 틀) · `todo.html`(준비 중 박스)
- `static/` : `css/` · `js/` · `images/` · `json/` · `naeil-v4/`
- `data/` : 편의시설 CSV 4개 · 출처 (`python manage.py load_facility` 로 DB 에 넣음)

## 자주 고치는 곳
- **메뉴 추가 · 이름 변경** : `home/context_processors.py` 의 `MENU` → 헤더 · 햄버거 메뉴 · 서브탭에 한 번에 반영
- **사이트 색** : `static/css/common.css` 맨 위 `:root` 의 `--main`
- **맞춤매물 홈**은 `home/templates/index.html`, 화면 구성과 동작은 `static/naeil-v4/v4.js`, 지도는 `map.js`, 스타일은 `v4.css`에서 수정합니다.
- **새 페이지 만들기** : 앱 `views.py` 에 함수 → 같은 앱 `urls.py` 에 path → 앱 `templates/` 에 html (`{% extends 'sub_base.html' %}`)
- **html 파일 이름은 앱끼리 겹치면 안 됨** (예: find 와 compare 둘 다 listing.html 이면 하나만 보임)

## [2026-12] 메뉴 구조 변경 (naeil_13)
메인 화면(`home/templates/index.html`)은 그대로 두고, 헤더 메뉴를 4개로 바꿨어요. 메뉴는 `home/context_processors.py` 의 `MENU` 에서 한 번에 관리해요.

| 헤더 메뉴 | 하위 페이지 | 주소 | 파일 |
|---|---|---|---|
| 맞춤매물 | 지도 + 왼쪽 패널(목록 · 매물 요약 팝업) | `/find/listing/` (`?q=신림동`) | `find/templates/listing.html` · `static/js/listing.js` |
| | 매물 상세 | `/find/listing/3/` | `find/templates/detail.html` · `static/js/detail.js` |
| 동네궁합 | 테스트 (나의 하루 6 + 성향 8 + 이건 싫어요 7) | `/recommend/match/` | `recommend/templates/match.html` · `static/js/recommend.js` |
| | 결과 · 자취생활 미리보기 | `/recommend/result/` | `recommend/templates/result.html` · `static/js/recommend.js` |
| 자취 가이드 (새 앱 `guide`) | 계약·입주 체크 · 전세 자가진단 · 피해 대처 | `/guide/checklist/` · `/guide/selfcheck/` · `/guide/damage/` | `guide/templates/*.html` · `static/js/guide.js` |
| 커뮤니티 (새 앱 `community`) | 동네 이야기(예전 동네커뮤니티) · 자취생 공구 · 우리동네 소식 · 전국 동네 가이드 | `/community/story/` 등 | `community/templates/*.html` · `static/js/community.js` |
| 찜 목록 (헤더 하트, 새 앱 `wish`) | 찜한 매물 · 비교함 · 비교 기록 | `/wish/likes/` · `/wish/compare/` · `/wish/history/` | `wish/templates/*.html` · `static/js/wish.js` |

- 공통 계산(출근 시간 · 교통비 · 등기 점수 · 테스트 질문) : `static/js/naeil.js`
- 찜 · 비교함 · 비교 기록 · 테스트 답 · 체크리스트 저장 : `static/js/store.js` (지금은 브라우저 localStorage → 나중에 모델로 옮기기)
- 새 화면 공통 스타일 : `static/css/naeil.css`
- 예전 주소는 새 주소로 이동만 해요 : `/find/community/` → `/community/story/`, `/find/guide/` → `/community/seoulguide/`, `/member/likes/` → `/wish/likes/`, `/compare/listing/` → `/wish/compare/`
- 구별 · 동별 비교(`compare` 앱)는 메뉴에서 빠졌지만 메인 화면 링크용으로 남겨 둠
- 매물 상세의 귀갓길 · 생활 편의는 `python manage.py load_json` 으로 DB 를 채우면 `/find/api/nearby/` 의 실제 거리 · 개수로 바뀜
- 새 앱은 모델이 없어서 `migrate` 를 다시 할 필요 없음

## [2026-12] 타깃 변경 : 전국 1인 20·30대 청년 (직장인 · 대학생) (naeil_14)

메인 화면은 디자인 · 순서 그대로 두고 글만 바꿈 (`home/templates/index.html`).
헤더 메뉴는 5개 : 맞춤매물 · **생활맞춤** · 동네궁합 · 자취 가이드 · 커뮤니티

| 메뉴 | 하위 페이지 | 주소 | 파일 |
|---|---|---|---|
| 맞춤매물 | 전국 지도 · 매물 상세 | /find/listing/ · /find/listing/3/ | find/templates/listing.html · detail.html, static/js/listing.js · detail.js |
| 생활맞춤 (새 앱 `commute`) | 통근 동네 찾기 · 지도 · 가성비 매물 | /commute/base/ · dong/ · value/ | commute/templates/commute_○○.html, static/js/commute.js |
| 동네궁합 | 테스트 · 결과 · 미리보기 | /recommend/match/ · result/ | static/js/recommend.js |
| 자취 가이드 | 계약·입주 체크 · 전세 자가진단 · 피해 대처 · **청년 지원** | /guide/… · /guide/youth/ | guide/templates/youth.html |
| 커뮤니티 | 동네 이야기(+ 우리동네 소식) · **학교 · 회사 글** · 자취생 공구 | /community/story/ · board/ · groupbuy/ | static/js/community.js |
| 찜 목록 · 마이페이지 | 찜한 매물 · 비교함 · 비교 기록 / 생활 프로필 | /wish/… · /member/mypage/ | static/js/wish.js |

- **생활 프로필** = 동네궁합 답(`Store.ans`) + 기준점 찾기에서 고친 값(`Store.prof`). 모든 페이지가 `NE.profile()` 로 같은 값을 씀
- **동네궁합 나의 하루 7문항** : 맨 앞 '직장인 / 대학생' 에 따라 회사 ↔ 학교, 야근 ↔ 수업 · 알바 질문으로 바뀜. 고른 회사 · 학교가 있는 지역의 동네만 비교
- **기준점** (업무지구 9 · 대학 8) : `static/js/naeil.js` 의 `PLACES`
- **전국 동네** : `nation.js` 의 전국 행정동 이름 · 위치로 `data.js` 가 목록을 만들고, 점수 · 시세는 DB 에서 옴 (nation.js 를 data.js 보다 먼저 불러와야 함)
- **매물** : DB(`find/models.py` 의 `Listing`)에 넣은 것만 보임
- **가성비 지수** = (생활만족도 ÷ 한 달 비용) ÷ 60분 안 동네 평균 × 100
- 우리동네 소식 페이지(/community/news/)는 동네 이야기 오른쪽 칸으로 합침 (예전 주소는 그쪽으로 보냄)
- 생활만족도 계산(`weightsOf` · `scoreOf`)은 테스트 결과와 생활맞춤이 같이 쓰도록 `naeil.js` 로 옮김
- 시간 · 교통비 · 막차 여유는 직선거리로 추정한 값 → 길찾기 API · 지하철 시간표로 바꾸기
