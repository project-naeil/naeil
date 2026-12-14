python -I -X utf8 v22.py && rm -rf r22 && powershell -NoProfile -ExecutionPolicy Bypass -File render_all.ps1 "$(pwd -W|tr / '\\')" '*_v22.pptx' r22
