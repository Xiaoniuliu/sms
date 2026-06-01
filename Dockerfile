FROM node:22-bookworm-slim AS frontend-build

WORKDIR /ui

COPY frontend/package*.json ./
RUN npm ci

COPY frontend ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-17 AS backend-build

WORKDIR /workspace

COPY pom.xml pom.xml
COPY src src
COPY --from=frontend-build /ui/dist src/main/resources/static

RUN mvn -q -DskipTests package \
    && cp target/*.jar app.jar

FROM eclipse-temurin:17-jre

WORKDIR /app

COPY --from=backend-build /workspace/app.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
