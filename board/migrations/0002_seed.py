# 처음 migrate 할 때 공지사항 · 자주묻는질문 예시 글을 넣어 줌 (메인 화면이 비어 보이지 않게)
# 필요 없으면 /admin/ 에서 지우면 됨
from django.db import migrations

NOTICES = [
    ('맞춤매물 메뉴 추가 안내', '맞춤매물 메뉴가 새로 생겼어요. 예산 · 방 구조 · 출퇴근 거리를 고르면 안심점수가 높은 매물부터 보여드려요.'),
    ('안심점수 계산 기준이 일부 바뀌었어요', '가로등 · 보안등 데이터가 추가되어 안전 점수 계산 기준이 일부 바뀌었어요.'),
    ('내일의 집 서비스 오픈 안내', '혼자 사는 사람을 위한 안심 자취 서비스, 내일의 집이 문을 열었어요.'),
]
FAQS = [
    ('안심점수는 어떻게 계산하나요?', '안전(CCTV · 가로등 · 경찰서) · 편의(편의점 · 카페 · 세탁소 · 약국) · 주거비(전 · 월세 시세) 데이터를 모아 동네별 점수로 계산해요. 자세한 출처는 데이터출처 페이지에서 볼 수 있어요.'),
    ('서울 말고 다른 지역도 볼 수 있나요?', '지금은 서울 25개 구만 제공하고 있어요. 다른 지역은 차례로 늘려 갈 예정이에요.'),
    ('맞춤매물은 실제 매물인가요?', '공개된 실거래 데이터를 바탕으로 보여 드리는 참고용 정보예요. 계약 전에는 꼭 중개사무소와 등기부등본으로 직접 확인해 주세요.'),
]


def seed(apps, schema_editor):
    Notice = apps.get_model('board', 'Notice')
    Faq = apps.get_model('board', 'Faq')
    for title, content in NOTICES:          # 마지막에 만든 글이 최신 → 오픈 안내가 맨 위
        Notice.objects.create(title=title, content=content)
    for i, (q, a) in enumerate(FAQS):
        Faq.objects.create(question=q, answer=a, order=i)


def unseed(apps, schema_editor):
    apps.get_model('board', 'Notice').objects.all().delete()
    apps.get_model('board', 'Faq').objects.all().delete()


class Migration(migrations.Migration):
    dependencies = [('board', '0001_initial')]
    operations = [migrations.RunPython(seed, unseed)]
