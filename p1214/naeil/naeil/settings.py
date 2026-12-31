# =====================================================================
# naeil/settings.py : 프로젝트 전체 설정
# ---------------------------------------------------------------------
#  ★ 자주 보는 곳
#    INSTALLED_APPS : 앱(카테고리)을 새로 만들면 여기에 이름 추가
#    TEMPLATES      : html 찾는 위치 (각 앱 폴더의 templates/)
#    STATIC         : css · js · 그림 위치 (각 앱 폴더의 static/)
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
    # ---- 내일의 집 앱 : 폴더 이름 = 메뉴 ----
    'common',            # 모든 화면이 같이 쓰는 것 (헤더 · 하단 · 지도 · 데이터)
    'home',              # 홈                       /
    'menu1_listing',     # 1 맞춤매물 · 청약주택      /listing/
    'menu2_bill',        # 2 한 달 영수증            /bill/
    'menu3_town',        # 3 동네궁합                /town/
    'menu4_guide',       # 4 자취 가이드             /guide/
    'menu5_community',   # 5 커뮤니티                /community/
    'event_test',        # 이벤트 : 동네 찾기 테스트   /event/test/
    'member',            # 회원가입 · 로그인 · 마이페이지 /member/
    'board',             # 고객센터 (공지 · FAQ · Q&A) /board/
    'etc',               # 약관 · 개인정보 · 데이터출처 /etc/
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
# 템플릿(html) : 각 앱 폴더의 templates/ 안에서 찾음
#   모든 화면의 틀은 common/templates/base.html · sub_base.html
#   ★ 앱이 달라도 html 파일 이름이 겹치면 안 됨 (먼저 찾은 파일 하나만 쓰임)
# ---------------------------------------------------------------------
TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',     # html 에서 {{ request }} 사용
                'django.contrib.auth.context_processors.auth',    # html 에서 {{ user }} 사용
                'django.contrib.messages.context_processors.messages',
                'common.context_processors.site',                 # 모든 html 에 메뉴(MENU) · 회원 정보(ME) 전달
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
# static : 각 앱 폴더의 static/앱이름/ 안에 css · js 가 있음
#   html 에서  {% load static %}  →  {% static 'common/css/common.css' %}
# ---------------------------------------------------------------------
STATIC_URL = 'static/'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'


# ---------------------------------------------------------------------
# 로그인 관련 (member 앱)
# ---------------------------------------------------------------------
LOGIN_URL = 'member:login'          # @login_required 페이지에 로그인 안 하고 들어오면 여기로 보냄
LOGIN_REDIRECT_URL = 'home:index'   # 로그인 성공 후 이동
LOGOUT_REDIRECT_URL = 'home:index'  # 로그아웃 후 이동


# ---------------------------------------------------------------------
# API 키 : 값은 .env 에 적고 여기서 꺼내 씀 (코드에 직접 쓰지 않기)
# ---------------------------------------------------------------------
KAKAO_MAP_KEY = os.getenv('KAKAO_MAP_KEY', '')      # 카카오맵 JavaScript 키. 비어 있으면 직접 그린 지도를 씀 (common/static/common/js/map.js)
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY', '')    # '무엇이든 물어보세요' 에 AI 를 연결할 때 쓸 자리 (아직 쓰지 않음)

# 소셜 로그인 키 : 비워 두면 그 버튼은 '준비 중' 이라고 나옴 (발급 방법은 README.md)
SOCIAL_KEYS = {k: {'id': os.getenv(f'{k.upper()}_LOGIN_ID', '').strip(), 'secret': os.getenv(f'{k.upper()}_LOGIN_SECRET', '').strip()} for k in ('kakao', 'naver', 'google')}

# 가입 인증 메일을 보내는 계정 : 지메일 · 네이버 메일 주소와 '앱 비밀번호' (만드는 방법은 README.md)
#   비워 두면 메일을 보내지 않고 인증번호가 서버 창(터미널)에 나옴
MAIL_ID = os.getenv('MAIL_ID', '').strip()
MAIL_PASSWORD = os.getenv('MAIL_PASSWORD', '').replace(' ', '').strip()
MAIL_READY = bool(MAIL_ID and MAIL_PASSWORD)
EMAIL_BACKEND = f"django.core.mail.backends.{'smtp' if MAIL_READY else 'console'}.EmailBackend"
EMAIL_HOST = 'smtp.naver.com' if MAIL_ID.lower().endswith('@naver.com') else 'smtp.gmail.com'
EMAIL_PORT, EMAIL_USE_TLS, EMAIL_TIMEOUT = 587, True, 10
EMAIL_HOST_USER, EMAIL_HOST_PASSWORD = MAIL_ID, MAIL_PASSWORD
DEFAULT_FROM_EMAIL = f'내일의 집 <{MAIL_ID}>' if MAIL_ID else 'naeil@localhost'
