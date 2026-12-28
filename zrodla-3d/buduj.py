# W tym folderze: npm ci && python3 buduj.py  -> ../model3d.js
# Plik ../cialo-8.bin to gotowy model (gzip): siatka, warstwy, kości i ścięgna. Tworzy go atlas/eksport7.py z atlasu Z-Anatomy.
import subprocess
subprocess.check_call('npx esbuild app.js --bundle --minify --format=iife --target=es2022 --charset=utf8 --legal-comments=eof --outfile=../model3d.js --log-level=warning', shell=True)
