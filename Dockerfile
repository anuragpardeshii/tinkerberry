FROM node:24-alpine AS frontend
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM golang:1.25-alpine AS api
WORKDIR /build
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /app ./cmd/api

FROM alpine:3.23
RUN apk add --no-cache ca-certificates && addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=api /app ./tinkerberry
COPY --from=frontend /build/frontend/dist ./frontend
COPY backend/data ./data
RUN mkdir uploads && chown -R app:app /app
USER app
ENV API_ADDR=0.0.0.0:8080 WEB_DIR=/app/frontend UPLOAD_DIR=/app/uploads
EXPOSE 8080
CMD ["./tinkerberry"]
