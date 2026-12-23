FROM gcr.io/distroless/nodejs24-debian13:nonroot

ENV NODE_ENV=production \
    PORT=8080

WORKDIR /app

COPY --chown=65532:65532 src ./src

EXPOSE 8080

CMD ["src/server.js"]
