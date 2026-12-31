# event_test/apps.py : 이벤트 동네 찾기 테스트 (질문 7개 → 동네 추천 (메뉴에는 없고 홈 카드에서 들어옴))
from django.apps import AppConfig


class EventTestConfig(AppConfig):
    name = 'event_test'
    verbose_name = '이벤트 동네 찾기 테스트'
