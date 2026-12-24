# syntax=docker/dockerfile:1
# One file for the six services. SERVICE says which one, and Docker builds the code only once for all of them.

FROM maven:3.9-eclipse-temurin-21-alpine AS build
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
USER app
EXPOSE ${PORT}
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=5 \
  CMD wget -q -O /dev/null "http://localhost:${PORT}/actuator/health" || exit 1
ENTRYPOINT ["java", "-jar", "app.jar"]
