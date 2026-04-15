@rem Gradle startup script for Windows

@if "%DEBUG%"=="" @echo off
@rem Set local scope for the variables with windows NT shell
if "%OS%"=="Windows_NT" setlocal

set DIRNAME=%~dp0
set APP_BASE_NAME=%~n0

@rem Resolve JAVA_HOME
if defined JAVA_HOME goto init

@rem Try Android Studio locations
if exist "%LOCALAPPDATA%\Android\Sdk" (
    for /d %%j in ("%PROGRAMFILES%\Android\Android Studio\jbr") do (
        if exist "%%j\bin\java.exe" set JAVA_HOME=%%j
    )
)

:init
set JAVACMD=%JAVA_HOME%\bin\java.exe
if not exist "%JAVACMD%" set JAVACMD=java

@rem Download wrapper jar if missing
set WRAPPER_JAR=%DIRNAME%gradle\wrapper\gradle-wrapper.jar
if not exist "%WRAPPER_JAR%" (
    echo Downloading gradle-wrapper.jar...
    mkdir "%DIRNAME%gradle\wrapper" 2>nul
    powershell -Command "Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/gradle/gradle/v8.2.1/gradle/wrapper/gradle-wrapper.jar' -OutFile '%WRAPPER_JAR%'"
)

"%JAVACMD%" -classpath "%WRAPPER_JAR%" org.gradle.wrapper.GradleWrapperMain %*
