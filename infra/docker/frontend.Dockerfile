FROM node:22-alpine AS base
WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY apps/frontend/package.json apps/frontend/package.json

RUN corepack enable

CMD ["sh", "-c", "echo 'Frontend production container skeleton - fill in later slices.'"]
