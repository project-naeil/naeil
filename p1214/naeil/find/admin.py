# =====================================================================
# find/admin.py : 관리자 페이지(/admin/)에서 시설 위치(Facility) 보기 · 검색
#   처음 naeil 프로젝트 home/admin.py 그대로
# =====================================================================
from django.contrib import admin
from .models import ApplyNotice, ApplyPlace, Deal, DongStat, Facility, Listing


@admin.register(Facility)
class FacilityAdmin(admin.ModelAdmin):
    list_display = ('kind', 'name', 'lat', 'lng', 'qty')   # 목록에 보일 칸
    list_filter = ('kind',)                                # 오른쪽 '종류' 필터
    search_fields = ('name',)                              # 위쪽 검색창 (이름 · 주소로 검색)


@admin.register(Listing)
class ListingAdmin(admin.ModelAdmin):
    list_display = ('id', 'sido', 'gu', 'dong', 'kind', 'room_type', 'deposit', 'rent', 'is_active')
    list_filter = ('sido', 'kind', 'room_type', 'is_active')
    search_fields = ('gu', 'dong')


@admin.register(DongStat)
class DongStatAdmin(admin.ModelAdmin):
    list_display = ('code', 'sido', 'gu', 'dong', 'monthly', 'conv', 'cctv', 'updated_at')
    list_filter = ('sido',)
    search_fields = ('gu', 'dong', 'code')


@admin.register(Deal)
class DealAdmin(admin.ModelAdmin):
    list_display = ('type', 'name', 'sido', 'gu', 'dong', 'w_dep', 'w_rent', 'j_dep', 's_price', 'apply')
    list_filter = ('type', 'sido')
    search_fields = ('name', 'address')


@admin.register(ApplyNotice)
class ApplyNoticeAdmin(admin.ModelAdmin):
    list_display = ('title', 'type', 'sido', 'gu', 'start', 'end', 'source')
    list_filter = ('type', 'sido')
    search_fields = ('title', 'gu')


@admin.register(ApplyPlace)
class ApplyPlaceAdmin(admin.ModelAdmin):
    list_display = ('name', 'type', 'sido', 'gu', 'address', 'spot')
    list_filter = ('type', 'sido')
    search_fields = ('name', 'address')
    raw_id_fields = ('notice',)
