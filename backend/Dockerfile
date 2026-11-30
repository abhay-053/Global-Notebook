FROM eclipse-temurin:25-jdk AS build

WORKDIR /workspace
COPY . .
RUN ./mvnw --batch-mode --no-transfer-progress package

FROM eclipse-temurin:25-jre

WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /workspace/target/global-notebook-backend-0.1.0-SNAPSHOT.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
