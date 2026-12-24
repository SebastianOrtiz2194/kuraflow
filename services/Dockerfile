# syntax=docker/dockerfile:1
# One file for the six services. SERVICE says which one, and Docker builds the code only once for all of them.

FROM maven:3.10.2-eclipse-temurin-27-alpine AS build
WORKDIR /build
COPY . .
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -DskipTests package

FROM eclipse-temurin:21-jre-alpine AS layers
ARG SERVICE
WORKDIR /layers
COPY --from=build /build/${SERVICE}/target/${SERVICE}-*.jar app.jar
RUN java -Djarmode=tools -jar app.jar extract --layers --destination app

FROM eclipse-temurin:21-jre-alpine
ARG PORT
ENV PORT=${PORT}
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
# The libraries change less than our code, so they come first and stay in the cache.
COPY --from=layers /layers/app/dependencies/ ./
COPY --from=layers /layers/app/spring-boot-loader/ ./
COPY --from=layers /layers/app/snapshot-dependencies/ ./
COPY --from=layers /layers/app/application/ ./
# Without limits, Java takes a quarter of the computer for each service. HEAP is what our own objects may use.
ENV HEAP=128m
ENV JAVA_FLAGS="-XX:+UseSerialGC -XX:MinHeapFreeRatio=15 -XX:MaxHeapFreeRatio=30 -XX:ReservedCodeCacheSize=64m -XX:MaxDirectMemorySize=32m -Xss512k -XX:+ExitOnOutOfMemoryError"
# Starts the service once, without a database, and keeps the classes that it loaded. That saves about 70 MB for each service.
RUN java $JAVA_FLAGS -XX:ArchiveClassesAtExit=classes.jsa -Dspring.context.exit=onRefresh \
    -Djwt.secret=only-while-the-image-is-built-never-later -Dspring.flyway.enabled=false -Dspring.jpa.hibernate.ddl-auto=none \
    -Dspring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access=false -Dspring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect \
    -jar app.jar > /dev/null
USER app
EXPOSE ${PORT}
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=5 \
  CMD wget -q -O /dev/null "http://localhost:${PORT}/actuator/health" || exit 1
ENTRYPOINT ["sh", "-c", "exec java -Xmx$HEAP $JAVA_FLAGS -XX:SharedArchiveFile=classes.jsa -jar app.jar"]
