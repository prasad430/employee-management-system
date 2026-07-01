FROM node:20-alpine

WORKDIR /app

# Install dependencies first (better layer caching).
COPY package*.json ./
RUN npm install --omit=dev

COPY . .

# Uploaded files persist here (mount a volume in production).
RUN mkdir -p uploads

EXPOSE 5000
CMD ["node", "src/server.js"]
