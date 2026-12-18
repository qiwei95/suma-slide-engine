#!/bin/zsh
set -eu
cd -- "${0:A:h}"
export PATH="$HOME/.local/bin:$HOME/Library/Application Support/fnm:/opt/homebrew/bin:/usr/local/bin:$PATH"
engine="${SUMA_SLIDE_ENGINE:-$HOME/Desktop/Claude/tools/suma-slide-engine}"
if [[ ! -f "$engine/bin/slides.mjs" && -f ../../tools/suma-slide-engine/bin/slides.mjs ]]; then
  engine=../../tools/suma-slide-engine
fi
if [[ ! -f "$engine/bin/slides.mjs" ]]; then
  echo "请先安装 suma-slide-engine，或设置 SUMA_SLIDE_ENGINE 指向引擎目录。"
  exit 1
fi
if ! command -v node >/dev/null && command -v fnm >/dev/null; then
  exec fnm exec --using=22 node "$engine/bin/slides.mjs" serve . --open
fi
exec node "$engine/bin/slides.mjs" serve . --open
