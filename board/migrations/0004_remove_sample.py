# [추가 2026-12-24] 처음 넣었던 예시 공지 3개 지우기 + 매물 FAQ 답 고치기
#   제목과 내용이 처음 그대로인 것만 지우고 고침 (관리자 페이지에서 직접 고친 글은 그대로 둠)
from importlib import import_module
from django.db import migrations

SEED = import_module('board.migrations.0002_seed')
Q = '맞춤매물은 실제 매물인가요?'
NEW = '매물은 등록된 것만 보여 드려요. 계약 전에는 꼭 중개사무소와 등기부등본으로 직접 확인해 주세요.'

Q2, OLD2 = '서울 말고 다른 지역도 볼 수 있나요?', '네, 전국 17개 시·도의 행정동을 모두 볼 수 있어요. 지금 보이는 매물과 점수는 화면 확인용 예시예요.'
NEW2 = '네, 전국 17개 시·도의 행정동을 모두 볼 수 있어요. 매물과 동네 점수는 준비되는 지역부터 보여 드려요.'


def clean(apps, schema_editor):
    Notice, Faq = apps.get_model('board', 'Notice'), apps.get_model('board', 'Faq')
    for title, content in SEED.NOTICES:
        Notice.objects.filter(title=title, content=content).delete()
    Faq.objects.filter(question=Q2, answer=OLD2).update(answer=NEW2)
    Faq.objects.filter(question=Q, answer=dict(SEED.FAQS)[Q]).update(answer=NEW)


class Migration(migrations.Migration):
    dependencies = [('board', '0003_nationwide_faq')]
    operations = [migrations.RunPython(clean, migrations.RunPython.noop)]
