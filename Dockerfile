# Change from 18 to 22
FROM node:22-alpine

WORKDIR /app

# Copy package files first
COPY package.json package-lock.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application
COPY . .

EXPOSE 3000

# Start Vite
CMD ["npm", "run", "dev", "--", "--host"]