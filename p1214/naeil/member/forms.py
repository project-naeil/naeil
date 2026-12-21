# =====================================================================
# member/forms.py : 회원가입 입력칸
# ---------------------------------------------------------------------
#  처음 naeil 프로젝트 home/forms.py 의 SignupForm 을 옮김
#  UserCreationForm(아이디 · 비밀번호 · 비밀번호 확인) 에 '이메일' 칸을 하나 더 붙인 폼
#    clean_email() : 이메일이 이미 가입돼 있으면 에러 (같은 이메일로 두 번 가입 못 하게)
#    clean_필드이름() 함수를 만들면 form.is_valid() 할 때 Django 가 자동으로 불러서 검사함
# =====================================================================
from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User


# 회원가입 폼 : 아이디 / 이메일 / 비밀번호 / 비밀번호 확인
class SignupForm(UserCreationForm):
    email = forms.EmailField(label='이메일', required=True)

    class Meta:
        model = User
        fields = ('username', 'email')
        labels = {'username': '아이디'}

    def clean_email(self):
        email = self.cleaned_data['email']
        if User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError('이미 가입된 이메일이에요.')
        return email
