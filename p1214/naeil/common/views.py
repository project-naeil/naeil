# common/views.py : data 폴더의 파일을 브라우저로 보내기
from django.http import FileResponse, HttpResponseNotModified, JsonResponse
from .data_pack import DataError, ready


def data(request):
    """data 폴더의 파일이 바뀌었으면 다시 묶고(10초 안팎), 그대로면 묶어 둔 파일을 바로 보냄"""
    try:
        path, tag = ready()
    except DataError as e:                       # 파일이 없거나 열 이름이 다르면 화면에 이유를 보여 줌
        return JsonResponse({'error': str(e)}, status=500)
    if request.headers.get('If-None-Match') == tag:
        return HttpResponseNotModified(headers={'ETag': tag})
    res = FileResponse(open(path, 'rb'), content_type='application/octet-stream')
    res['ETag'], res['Cache-Control'] = tag, 'no-cache'      # 브라우저에 저장해 두고, 바뀌었는지만 물어봄
    return res
