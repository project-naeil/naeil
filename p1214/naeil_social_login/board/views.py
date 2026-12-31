# =====================================================================
# board/views.py : 💬 고객센터 (Q&A · 공지사항 · 자주묻는질문 · 고객센터)
# ---------------------------------------------------------------------
#  함수                    html (board/templates/)   주소
#  qna()                   qna.html                  /board/qna/
#  qview(pk)               qview.html                /board/qna/3/
#  qwrite()                qwrite.html               /board/qna/write/   (로그인 필요)
#  notice()                notice.html               /board/notice/
#  nview(pk)               nview.html                /board/notice/3/
#  faq()                   faq.html                  /board/faq/
#  support()               support.html              /board/support/
#  CSS : common/static/common/css/sub.css   JS : board/static/board/board.js (FAQ 펼치기)
# =====================================================================
from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.core.paginator import Paginator
from .models import Notice, Faq, Question
from .forms import QuestionForm


# ---------------------------------------------------------------------
# Q&A
# ---------------------------------------------------------------------
def qna(request):
    """Q&A 목록 (10개씩 페이지 나눔)"""
    # select_related('user') : 작성자 정보를 한 번에 같이 가져옴 (DB 를 여러 번 안 읽게)
    questions = Question.objects.select_related('user')
    # Paginator(목록, 한 페이지 개수) → get_page(지금 페이지 번호)   주소 ?page=2
    page = Paginator(questions, 10).get_page(request.GET.get('page'))
    return render(request, 'qna.html', {'page': page})


def qview(request, pk):
    """Q&A 상세 : 주소의 숫자(pk)로 글 하나를 찾음. 없는 번호면 404 페이지"""
    q = get_object_or_404(Question, pk=pk)
    return render(request, 'qview.html', {'q': q})


@login_required   # 로그인 안 했으면 로그인 페이지로 보냄 (settings.py 의 LOGIN_URL), 로그인 후 다시 여기로
def qwrite(request):
    """Q&A 글쓰기 : GET = 빈 입력칸 보여 주기 / POST = 입력한 내용 저장"""
    if request.method == 'POST':
        form = QuestionForm(request.POST)       # 입력한 값을 폼에 담기
        if form.is_valid():                     # 빈칸 · 글자 수 검사 통과하면
            q = form.save(commit=False)         # 아직 DB 에 저장하지 않고 객체만 만듦
            q.user = request.user               # 작성자 = 지금 로그인한 사람
            q.save()                            # DB 에 저장
            return redirect('board:qview', pk=q.pk)   # 저장한 글 상세 페이지로 이동
    else:
        form = QuestionForm()                   # 처음 들어왔을 때는 빈 폼
    # 검사를 통과 못 하면 입력한 값 + 에러 메시지가 담긴 폼을 다시 보여 줌
    return render(request, 'qwrite.html', {'form': form})


# ---------------------------------------------------------------------
# 공지사항
# ---------------------------------------------------------------------
def notice(request):
    """공지사항 목록 (10개씩)"""
    page = Paginator(Notice.objects.all(), 10).get_page(request.GET.get('page'))
    return render(request, 'notice.html', {'page': page})


def nview(request, pk):
    """공지사항 상세"""
    n = get_object_or_404(Notice, pk=pk)
    return render(request, 'nview.html', {'n': n})


# ---------------------------------------------------------------------
# 자주묻는질문 · 고객센터
# ---------------------------------------------------------------------
def faq(request):
    """자주묻는질문 : 전체 목록 (누르면 펼치는 건 static/board/board.js)"""
    return render(request, 'faq.html', {'faqs': Faq.objects.all()})


def support(request):
    """고객센터 : 운영시간 · 문의 방법 안내"""
    return render(request, 'support.html')
