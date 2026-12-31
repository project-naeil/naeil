# =====================================================================
# board/forms.py : Q&A 글쓰기 입력칸
# ---------------------------------------------------------------------
#  ModelForm : models.py 의 Question 을 보고 입력칸(input · textarea)을 자동으로 만들어 줌
#  fields 에 적은 칸만 사용자에게 받음 (작성자 user 는 views.py 에서 로그인한 사람으로 넣음)
# =====================================================================
from django import forms
from .models import Question


class QuestionForm(forms.ModelForm):
    class Meta:
        model = Question
        fields = ['title', 'content']
        widgets = {   # 입력칸 모양 · 안내 문구
            'title': forms.TextInput(attrs={'placeholder': '제목을 입력해 주세요'}),
            'content': forms.Textarea(attrs={'placeholder': '궁금한 내용을 자세히 적어 주세요'}),
        }
