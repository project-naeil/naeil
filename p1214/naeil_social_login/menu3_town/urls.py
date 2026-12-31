# menu3_town/urls.py : 동네궁합 주소
from django.urls import path
from . import views

app_name = 'town'

urlpatterns = [
    path('', views.town, name='town'),   # /town/
]
