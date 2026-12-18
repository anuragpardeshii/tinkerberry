FROM node:24-alpine AS web
WORKDIR /build/web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM golang:1.25-alpine AS api
WORKDIR /build
COPY server/go.mod server/go.sum ./
RUN go mod download
COPY server/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /app ./cmd/api

FROM alpine:3.23
RUN apk add --no-cache ca-certificates && addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=api /app ./tinkerberry
COPY --from=web /build/web/dist ./web
COPY server/data ./data
RUN mkdir uploads && chown -R app:app /app
USER app
ENV API_ADDR=0.0.0.0:8080 WEB_DIR=/app/web UPLOAD_DIR=/app/uploads
EXPOSE 8080
CMD ["./tinkerberry"]
