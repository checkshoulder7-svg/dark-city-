#!/bin/bash
# copies this folder into the game's own GitHub project (never the keys) and pushes it
set -e
cd /home/claude/dark-city- && [ "$(git branch --show-current)" = main ]
git ls-files -z | xargs -0 rm -f
tar -C /home/claude/corner-lot --exclude=./node_modules --exclude=./out --exclude=./try --exclude='./apk/key.*' --exclude=./apk/app --exclude=./apk/out --exclude=./apk/dl --exclude=__pycache__ -cf - . | tar xf -
git add -A; if git ls-files | grep -E 'key\.(jks|pass)'; then echo "key in there, stopping"; exit 1; fi
git commit -qm "$1" && git push -q origin main 2>&1 | tail -2; git rev-parse HEAD; git ls-remote --heads origin
