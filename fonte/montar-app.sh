#!/bin/zsh
# Gera "Poker Lab.app" na pasta do projeto. Requer as ferramentas de linha de comando da Apple.
set -e
cd "${0:A:h}"; python3 montar.py
T=$(mktemp -d); A="$T/Poker Lab.app"; mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources"
swiftc -O -swift-version 5 -target "$(uname -m)-apple-macosx14.0" mac/main.swift -o "$A/Contents/MacOS/PokerLab"
cp ../PokerLab.html "$A/Contents/Resources/"; cp mac/icone.icns "$A/Contents/Resources/icone.icns"
cat > "$A/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict>
<key>CFBundleName</key><string>Poker Lab</string><key>CFBundleDisplayName</key><string>Poker Lab</string><key>CFBundleIdentifier</key><string>local.pokerlab.app</string><key>CFBundleExecutable</key><string>PokerLab</string><key>CFBundleIconFile</key><string>icone</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>1.0</string><key>CFBundleVersion</key><string>1</string><key>LSMinimumSystemVersion</key><string>14.0</string><key>NSHighResolutionCapable</key><true/><key>CFBundleDevelopmentRegion</key><string>pt-BR</string></dict></plist>
P
codesign --force --sign - "$A"
rm -rf "../Poker Lab.app"; mv "$A" "../Poker Lab.app"; rmdir "$T"; echo "Pronto: Poker Lab.app"
