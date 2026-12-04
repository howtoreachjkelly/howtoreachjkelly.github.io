#!/bin/bash
# Builds WordCount.app in this folder. Needs Xcode or the Command Line Tools
# (install with: xcode-select --install). Requires macOS 11 or later.
set -euo pipefail
cd "$(dirname "$0")"

APP="WordCount.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS"

swiftc -parse-as-library -O WordCount.swift -o "$APP/Contents/MacOS/WordCount"

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key><string>WordCount</string>
    <key>CFBundleIdentifier</key><string>local.wordcount</string>
    <key>CFBundleName</key><string>Word Count</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleShortVersionString</key><string>1.0</string>
    <key>LSMinimumSystemVersion</key><string>11.0</string>
    <key>NSHighResolutionCapable</key><true/>
</dict>
</plist>
PLIST

codesign --force --sign - "$APP"
echo "Built $(pwd)/$APP"
