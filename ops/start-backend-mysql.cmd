@echo off
setlocal
cd /d D:\sms
if not exist D:\sms\target mkdir D:\sms\target
call "C:\Program Files\apache-maven-3.9.14\bin\mvn.cmd" "-Dspring-boot.run.profiles=mysql" spring-boot:run 1>> D:\sms\target\mysql-8080.log 2>> D:\sms\target\mysql-8080.err.log
