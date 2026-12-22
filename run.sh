#!/usr/bin/env bash
# تشغيل محلي سريع: ./run.sh ثم افتح http://localhost:5000
# لوحة الإدارة: DAI_ADMIN_KEY=مفتاح-من-16-حرفاً-على-الأقل ./run.sh ثم افتح /admin
cd "$(dirname "$0")/src/DaiStore.Api" && exec dotnet run --urls http://localhost:5000
