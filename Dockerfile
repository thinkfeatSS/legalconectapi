FROM node:22-alpine AS dev
WORKDIR /app
RUN apk add --no-cache openssl
COPY package*.json tsconfig*.json nest-cli.json ./
RUN npm ci
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh
ENTRYPOINT ["/docker-entrypoint.sh"]
EXPOSE 3000
CMD ["sh", "-c", "npx prisma generate && npx prisma migrate deploy && npm run start:dev"]

FROM node:22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl
COPY package*.json ./
RUN npm ci
RUN node -e "const fs=require('fs'),p='/app/node_modules/@adminjs/nestjs/package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8'));pkg.exports['.']['require']='./build/index.js';pkg.exports['.']['default']='./build/index.js';pkg.main='./build/index.js';fs.writeFileSync(p,JSON.stringify(pkg,null,2));"
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS production
WORKDIR /app
RUN apk add --no-cache openssl
COPY package*.json ./
RUN npm ci --omit=dev
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh
ENTRYPOINT ["/docker-entrypoint.sh"]
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY prisma ./prisma

EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
