# community/apps.py : 앱 기본 설정 (settings.py 의 INSTALLED_APPS 에 'community' 로 등록됨)
from django.apps import AppConfig


class CommunityConfig(AppConfig):
    name = 'community'
    verbose_name = '커뮤니티'
