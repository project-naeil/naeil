# compare/apps.py : 앱 기본 설정 (settings.py 의 INSTALLED_APPS 에 'compare' 로 등록됨)
#   verbose_name : 관리자 페이지에 보이는 앱 이름
from django.apps import AppConfig


class CompareConfig(AppConfig):
    name = 'compare'
    verbose_name = '비교'
