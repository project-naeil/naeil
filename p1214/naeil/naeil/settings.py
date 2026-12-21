# =====================================================================
# naeil/settings.py : 프로젝트 전체 설정
# ---------------------------------------------------------------------
#  ★ 자주 보는 곳
#    INSTALLED_APPS : 앱(카테고리)을 새로 만들면 여기에 이름 추가
#    TEMPLATES      : html 찾는 위치 (프로젝트 templates/ + 각 앱 templates/)
#    STATIC         : css · js · images · json 위치 (프로젝트 static/)
#    API 키         : 맨 아래 'API 키' 부분 → 값은 .env 파일에 적음 (코드에 직접 쓰지 않기)
# =====================================================================
import os
from pathlib import Path
from dotenv import load_dotenv   # pip install python-dotenv  →  .env 파일을 읽어 주는 라이브러리

# BASE_DIR = manage.py 가 있는 폴더 (naeil/)
BASE_DIR = Path(__file__).resolve().parent.parent

# .env 파일의 값들을 환경변수로 불러옴  →  이후 os.getenv('이름') 으로 꺼내 씀
load_dotenv(BASE_DIR / '.env')


# ---------------------------------------------------------------------
# 보안 · 개발 모드
# ---------------------------------------------------------------------
# SECRET_KEY : .env 에 SECRET_KEY 값이 있으면 그 값, 비어 있거나 없으면 오른쪽 기본값 사용
SECRET_KEY = os.getenv('SECRET_KEY') or 'django-insecure-1ju%@4iwt4mxr6)ubpekj@97$d$^ey2jkm#5(x^@pu8cc2w*to'

# DEBUG = True : 개발 중 (에러 화면이 자세히 보임). 배포할 때는 False
DEBUG = True

ALLOWED_HOSTS = []


# ---------------------------------------------------------------------
# 앱 목록 : 앱 하나 = 카테고리 하나 (각 앱 폴더 안에 views.py · urls.py · templates/ 가 있음)
# ---------------------------------------------------------------------
INSTALLED_APPS = [
    'django.contrib.admin',          # 관리자 페이지 /admin/
    'django.contrib.auth',           # 회원(로그인) 기능
    'django.contrib.contenttypes',
    'django.contrib.sessions',       # 로그인 상태 유지
    'django.contrib.messages',
    'django.contrib.staticfiles',    # static 폴더 (css · js · images)
    # ---- 내일의 집 앱 ----
    'home',        # 메인                                    주소 /
    'member',      # 👤 회원 : 로그인 · 회원가입 · 마이페이지 · 좋아요    주소 /member/
    'find',        # 🏠 동네찾기 : 맞춤매물 · 동네커뮤니티              주소 /find/
    'compare',     # ⚖️ 비교 : 매물비교 · 구별비교 · 동별비교           주소 /compare/
    'recommend',   # 🎯 추천 : 동네궁합테스트                        주소 /recommend/
    'board',       # 💬 소통창구 : Q&A · 공지사항 · 자주묻는질문 · 고객센터  주소 /board/
    'etc',         # 📄 ETC : 이용약관 · 개인정보처리방침 · 데이터출처     주소 /etc/
    'guide',       # [추가] 📘 자취 가이드 : 계약·입주 체크 · 전세 자가진단 · 피해 대처   주소 /guide/
    'community',   # [추가] 💬 커뮤니티 : 동네 이야기 · 자취생 공구 · 우리동네 소식      주소 /community/
    'wish',        # [추가] ♡ 찜 목록 : 찜한 매물 · 비교함 · 비교 기록              주소 /wish/
    'commute',     # [추가] 🚇 출퇴근 · 통학 : 기준점 찾기 · 통근 동네 · 가성비 동네 · 근처 매물   주소 /commute/
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',          # form 의 {% csrf_token %} 검사
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'naeil.urls'   # 주소 시작점 = naeil/urls.py


# ---------------------------------------------------------------------
# 템플릿(html) 찾는 순서
#   1) DIRS     : 프로젝트 templates/  →  base.html · sub_base.html · todo.html (모든 앱이 같이 씀)
#   2) APP_DIRS : 각 앱 templates/     →  예) board/templates/qna.html
#   ★ views 에서 render(request, 'qna.html') 처럼 파일 이름만 쓰기 때문에
#     앱이 달라도 html 파일 이름이 겹치면 안 됨 (먼저 찾은 파일 하나만 쓰임)
# ---------------------------------------------------------------------
TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',     # html 에서 {{ request }} 사용
                'django.contrib.auth.context_processors.auth',    # html 에서 {{ user }} 사용
                'django.contrib.messages.context_processors.messages',
                'home.context_processors.site',                   # 모든 html 에 메뉴(MENU) · 카카오맵 키 전달
            ],
        },
    },
]

WSGI_APPLICATION = 'naeil.wsgi.application'


# ---------------------------------------------------------------------
# DB : 수업 기본 sqlite (manage.py 옆 db.sqlite3 파일)
#   오라클로 바꿀 때는 .env 의 ora_id · ora_pw · ora_dsn 을 읽어서 여기 설정
# ---------------------------------------------------------------------
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

# 비밀번호 규칙 (너무 짧거나 흔한 비밀번호 막기)
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# 한국어 · 한국 시간
LANGUAGE_CODE = 'ko-kr'
TIME_ZONE = 'Asia/Seoul'
USE_I18N = True
USE_TZ = True


# ---------------------------------------------------------------------
# static : css · js · images · json
#   html 에서  {% load static %}  →  {% static 'css/common.css' %}
# ---------------------------------------------------------------------
STATIC_URL = 'static/'
STATICFILES_DIRS = [BASE_DIR / 'static']

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'


# ---------------------------------------------------------------------
# 로그인 관련 (member 앱)
# ---------------------------------------------------------------------
LOGIN_URL = 'member:login'          # @login_required 페이지에 로그인 안 하고 들어오면 여기로 보냄
LOGIN_REDIRECT_URL = 'home:index'   # 로그인 성공 후 이동
LOGOUT_REDIRECT_URL = 'home:index'  # 로그아웃 후 이동


# ---------------------------------------------------------------------
# API 키 : 값은 .env 에 적고, 여기서는 이름만 정해서 꺼내 씀
#   views.py 에서 쓰는 법 :
#       from django.conf import settings
#       key = settings.SEOUL_API_KEY
#   .env 에 값이 없으면 '' (빈 값) → 그 API 를 쓰는 기능만 안 되고 사이트는 정상 실행
# ---------------------------------------------------------------------
KAKAO_MAP_KEY = os.getenv('KAKAO_MAP_KEY', '')      # 카카오맵 JavaScript 키 (지도 화면)
KAKAO_REST_KEY = os.getenv('KAKAO_REST_KEY', '')    # 카카오 REST API 키 (주소 → 좌표 변환 등)
SEOUL_API_KEY = os.getenv('SEOUL_API_KEY', '')      # 서울 열린데이터광장 (CCTV · 보안등 등)
DATA_GO_KR_KEY = os.getenv('DATA_GO_KR_KEY', '')    # 공공데이터포털 (국토교통부 전월세 실거래가 등)
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY', '')    # OpenAI (동네궁합테스트 결과 설명 등에 쓸 경우)
