@echo off
setlocal

set MYSQL_EXE=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe
set SQL_FILE=D:\sms\sql\mysql\001_sms_phase1_init.sql

"%MYSQL_EXE%" --default-character-set=utf8mb4 -uroot -padmin123 -e "DROP DATABASE IF EXISTS sms; CREATE DATABASE sms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
if errorlevel 1 exit /b 1

"%MYSQL_EXE%" --default-character-set=utf8mb4 -uroot -padmin123 sms < "%SQL_FILE%"
if errorlevel 1 exit /b 1

exit /b 0
