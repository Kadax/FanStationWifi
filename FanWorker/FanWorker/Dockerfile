
FROM mcr.microsoft.com/dotnet/runtime:10.0 AS base
USER $APP_UID
WORKDIR /app


# Этот этап используется для сборки проекта службы
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src

# Сначала копируем только файлы проектов — чтобы слой с restore кэшировался
COPY ["FanWorker/FanWorker.csproj", "FanWorker/"]
COPY ["FanModelDB/FanModelDB.csproj", "FanModelDB/"]

RUN dotnet restore "./FanWorker/FanWorker.csproj"

# Исходники проекта FanWorker
WORKDIR /src/FanWorker
COPY ["FanWorker/", "./"]

# Исходники проекта FanModelDB (нужны для сборки ProjectReference)
WORKDIR /src/FanModelDB
COPY ["FanModelDB/", "./"]

WORKDIR /src/FanWorker
RUN dotnet build "FanWorker.csproj" -c $BUILD_CONFIGURATION -o /app/build

# Этот этап используется для публикации проекта службы, который будет скопирован на последний этап
FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "FanWorker.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

# Этот этап используется в рабочей среде или при запуске из VS в обычном режиме (по умолчанию, когда конфигурация отладки не используется)
FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "FanWorker.dll"]
