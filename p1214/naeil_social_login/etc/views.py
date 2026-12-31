# =====================================================================
# etc/views.py : 📄 ETC (이용약관 · 개인정보처리방침 · 데이터출처)
# ---------------------------------------------------------------------
#  내용이 바뀌지 않는 안내 페이지라서 html 만 보여 줌 (문구는 각 html 에서 직접 수정)
#    terms()   → etc/templates/terms.html         주소 /etc/terms/
#    privacy() → etc/templates/privacy.html       주소 /etc/privacy/
#    data()    → etc/templates/data_source.html   주소 /etc/data/
# =====================================================================
from django.shortcuts import render


def terms(request):
    return render(request, 'terms.html')


def privacy(request):
    return render(request, 'privacy.html')


def data(request):
    # 파일 이름을 data.html 이 아니라 data_source.html 로 한 이유 : 이름이 너무 흔해서 다른 앱과 겹치지 않게
    return render(request, 'data_source.html')
