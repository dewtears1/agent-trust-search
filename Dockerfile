# Runs the stdio bridge to https://trust.llorm.com/mcp. No dependencies to install.
# Without network access it still answers initialize and tools/list from bin/offline.mjs.
FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY bin ./bin
ENTRYPOINT ["node", "bin/agent-trust-search.mjs"]
