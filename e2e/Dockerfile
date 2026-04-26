FROM mcr.microsoft.com/playwright:v1.52.0-noble

WORKDIR /app

# Copy package files first for better Docker layer caching —
# dependencies are re-installed only when package.json changes,
# not on every code change.
COPY package.json package-lock.json* ./
RUN npm install

# Copy test files and config
COPY . .

# Default command runs all Playwright tests
CMD ["npx", "playwright", "test"]
