# common/apps.py : 공통 (모든 화면이 같이 쓰는 것 (헤더 · 하단 · 지도 · 데이터 읽기 · 오른쪽 버튼))
from django.apps import AppConfig


class CommonConfig(AppConfig):
    name = 'common'
    verbose_name = '공통'
