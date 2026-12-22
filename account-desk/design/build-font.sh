#!/usr/bin/env bash
# 改过台词或界面文字后运行：把用到的字重新打包进 assets/yuan-*.woff2。
# 需要 pyftsubset（pip install fonttools brotli）和资源圆体 CN 的 Medium、Heavy 两个 ttf：
#   https://github.com/CyanoHao/Resource-Han-Rounded（SIL OFL 1.1）
# 用法：FONT_DIR=字体所在目录 design/build-font.sh
set -euo pipefail
cd "$(dirname "$0")/.."
font_dir="${FONT_DIR:-$HOME/.local/share/fonts/resource-han-rounded}"
words="$(mktemp)"; trap 'rm -f "$words"' EXIT
cat index.html ./*.js style.css > "$words"
for weight in Medium Heavy; do
  "${PYFTSUBSET:-pyftsubset}" "$font_dir/ResourceHanRoundedCN-$weight.ttf" --text-file="$words" --unicodes=U+20-7E \
    --flavor=woff2 --layout-features=kern --output-file="assets/yuan-${weight,,}.woff2"
done
ls -l assets/yuan-*.woff2
