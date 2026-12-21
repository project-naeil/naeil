# wish/apps.py : 앱 기본 설정 (settings.py 의 INSTALLED_APPS 에 'wish' 로 등록됨)
from django.apps import AppConfig


class WishConfig(AppConfig):
    name = 'wish'
    verbose_name = '찜 목록'
