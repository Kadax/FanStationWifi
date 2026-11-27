FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
USER $APP_UID
WORKDIR /app
EXPOSE 8080
EXPOSE 8081

# Этот этап используется для сборки проекта службы
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src

# Сначала копируем только файлы проектов — чтобы слой с restore кэшировался
COPY ["FanStationWifi.WebApi/FanStationWifi.WebApi.csproj", "FanStationWifi.WebApi/"]
COPY ["FanModelDB/FanModelDB.csproj", "FanModelDB/"]


RUN dotnet restore "./FanStationWifi.WebApi/FanStationWifi.WebApi.csproj"

WORKDIR /src/FanStationWifi.WebApi
COPY ["FanStationWifi.WebApi/", "./"]

# Исходники проекта FanModelDB (нужны для сборки ProjectReference)
WORKDIR /src/FanModelDB
COPY ["FanModelDB/", "./"]


WORKDIR /src/FanStationWifi.WebApi
RUN dotnet build "FanStationWifi.WebApi.csproj" -c $BUILD_CONFIGURATION -o /app/build

# Этот этап используется для публикации проекта службы, который будет скопирован на последний этап
FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "FanStationWifi.WebApi.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

# Этот этап используется в рабочей среде или при запуске из VS в обычном режиме (по умолчанию, когда конфигурация отладки не используется)
FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "FanStationWifi.WebApi.dll"]

