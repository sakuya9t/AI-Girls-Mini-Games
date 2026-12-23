#!/usr/bin/env bash
# 打 B站 Toy 的上传包：design/release/xiaoke-fenghao.zip，只装游戏本身。
# 用法：design/build-release.sh   之后用 toy_doctor.py 或 toy create 检查、上传。
set -euo pipefail
cd "$(dirname "$0")/.."
out=design/release/xiaoke-fenghao.zip
mkdir -p design/release
python3 - "$out" <<'P'
import sys, zipfile, pathlib
files = ['index.html', 'style.css', *sorted(p.name for p in pathlib.Path('.').glob('*.js')), *sorted(str(p) for p in pathlib.Path('assets').rglob('*') if p.is_file())]
with zipfile.ZipFile(sys.argv[1], 'w') as z:
    for name in files:
        info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0)); info.external_attr = 0o644 << 16
        packed = name.endswith(('.webp', '.woff2', '.mp3'))
        z.writestr(info, pathlib.Path(name).read_bytes(), zipfile.ZIP_STORED if packed else zipfile.ZIP_DEFLATED)
print(len(files), '个文件')
P
ls -lh "$out"
