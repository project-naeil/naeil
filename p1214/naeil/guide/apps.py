# guide/apps.py : 앱 기본 설정 (settings.py 의 INSTALLED_APPS 에 'guide' 로 등록됨)
from django.apps import AppConfig


class GuideConfig(AppConfig):
    name = 'guide'
    verbose_name = '자취 가이드'
