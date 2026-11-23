# Imagen para Render (runtime Docker). Contexto de compilación: carpeta backend/.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY ElArrecife.slnx ./
COPY src/ElArrecife.Api/ElArrecife.Api.csproj src/ElArrecife.Api/
RUN dotnet restore src/ElArrecife.Api/ElArrecife.Api.csproj
COPY src/ src/
RUN dotnet publish src/ElArrecife.Api/ElArrecife.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_ENVIRONMENT=Production
# Render define PORT; Program.cs escucha en ese puerto.
USER $APP_UID
ENTRYPOINT ["dotnet", "ElArrecife.Api.dll"]
