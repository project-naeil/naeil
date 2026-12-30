"""메인과 맞춤매물은 같은 Django 템플릿과 생활 프로필을 사용한다."""
from django.shortcuts import render
from django.views.decorators.cache import never_cache

from member.models import LifeProfile


@never_cache
def index(request):
    profile = None
    if request.user.is_authenticated:
        life = LifeProfile.objects.filter(user=request.user).first()
        if life:
            profile = life.as_js()
            profile['version'] = life.updated_at.isoformat()
    return render(request, 'index.html', {'life_profile': profile})

