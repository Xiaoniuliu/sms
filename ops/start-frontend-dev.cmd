@echo off
setlocal
cd /d D:\sms\frontend
call "D:\nodejs\node.exe" D:\sms\frontend\node_modules\vite\bin\vite.js --host 0.0.0.0 1>> D:\sms\frontend\vite-dev.log 2>> D:\sms\frontend\vite-dev.err.log
