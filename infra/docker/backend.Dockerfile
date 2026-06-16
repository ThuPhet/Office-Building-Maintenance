FROM node:22-alpine AS base
WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY apps/backend/package.json apps/backend/package.json

RUN corepack enable

CMD ["sh", "-c", "echo 'Backend production container skeleton - fill in later slices.'"]
