FROM golang:1.22-alpine AS builder

WORKDIR /app

ENV GOPROXY=https://goproxy.cn,direct
ENV GO111MODULE=on

RUN apk add --no-cache git

COPY . .

RUN go mod tidy

RUN CGO_ENABLED=0 GOOS=linux go build -o ximi-server ./cmd/server

FROM alpine:latest

RUN apk add --no-cache tzdata ca-certificates wget
ENV TZ=Asia/Shanghai

WORKDIR /app

COPY --from=builder /app/ximi-server /app/ximi-server

RUN mkdir -p /app/uploads

EXPOSE 8080

CMD ["/app/ximi-server"]
