# FAQ 예시 글을 전국 기준으로 고침 (지도 · 동네 비교가 전국으로 넓어짐)  [추가 2026-12-24]
from django.db import migrations

Q = '서울 말고 다른 지역도 볼 수 있나요?'
OLD = '지금은 서울 25개 구만 제공하고 있어요. 다른 지역은 차례로 늘려 갈 예정이에요.'
NEW = '네, 전국 17개 시·도의 행정동을 모두 볼 수 있어요. 지금 보이는 매물과 점수는 화면 확인용 예시예요.'


def swap(a, b):
    def run(apps, schema_editor):
        apps.get_model('board', 'Faq').objects.filter(question=Q, answer=a).update(answer=b)   # 직접 고친 글은 그대로 둠
    return run


class Migration(migrations.Migration):
    dependencies = [('board', '0002_seed')]
    operations = [migrations.RunPython(swap(OLD, NEW), swap(NEW, OLD))]
