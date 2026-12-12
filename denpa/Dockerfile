FROM ghcr.io/danything/denpa-aio:2.76.1

# distroless のまま、同梱の Bun で Home Assistant の構成を読み込む。
COPY options.mjs run.mjs /usr/local/lib/
CMD ["bun", "/usr/local/lib/run.mjs"]
