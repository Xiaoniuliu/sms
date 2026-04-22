FROM eclipse-temurin:17-jdk

WORKDIR /app

COPY pom.xml pom.xml
COPY src src

RUN ./mvnw -v >/dev/null 2>&1 || true

RUN apt-get update \
    && apt-get install -y maven \
    && mvn -q -DskipTests package \
    && cp target/*.jar app.jar \
    && apt-get purge -y maven \
    && apt-get autoremove -y \
    && rm -rf /var/lib/apt/lists/*

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
