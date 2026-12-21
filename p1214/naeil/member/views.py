# =====================================================================
# member/views.py : 👤 회원 (회원가입 · 마이페이지 · 좋아요)
# ---------------------------------------------------------------------
#  로그인 · 로그아웃은 Django 기본 기능(LoginView · LogoutView)을 member/urls.py 에서 바로 씀
#  회원 정보는 Django 기본 User 테이블(auth_user)에 저장됨 → 따로 모델을 만들지 않음
#    join()   → member/templates/join.html     주소 /member/join/
#    mypage() → member/templates/mypage.html   주소 /member/mypage/   (로그인 필요)
#    likes()  → member/templates/likes.html    주소 /member/likes/    (로그인 필요)
# =====================================================================
from django.shortcuts import render, redirect
from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from .forms import SignupForm   # 기본 회원가입 폼(아이디 · 비밀번호 · 비밀번호 확인) + 이메일 (member/forms.py)
from board.models import Question


def join(request):
    """회원가입 : 가입하자마자 로그인 상태로 만들고 메인으로 이동"""
    if request.user.is_authenticated:   # [추가] 이미 로그인했으면 가입 화면 대신 메인으로
        return redirect('home:index')
    if request.method == 'POST':
        form = SignupForm(request.POST)
        if form.is_valid():          # 아이디 중복 · 이메일 중복 · 비밀번호 규칙 · 비밀번호 확인 일치 검사
            user = form.save()       # auth_user 테이블에 저장 (비밀번호는 암호화돼서 저장됨)
            login(request, user)     # 바로 로그인
            return redirect('home:index')
    else:
        form = SignupForm()
    return render(request, 'join.html', {'form': form})


@login_required
def mypage(request):
    """마이페이지 : 내 정보 + 내가 쓴 Q&A 최근 5개"""
    my_questions = Question.objects.filter(user=request.user)[:5]   # WHERE user = 나
    return render(request, 'mypage.html', {'my_questions': my_questions})


def likes(request):
    """좋아요 : [수정 2026-12] 찜 목록 > 찜한 매물 로 옮김 (예전 주소로 들어오면 이동만)"""
    return redirect('wish:likes')
