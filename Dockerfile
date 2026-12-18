# Use the official Node.js image as the base image
FROM node:26.15.1-alpine

# Upgrade Alpine packages to pick up security patches
RUN apk upgrade --no-cache

# Set the working directory inside the container
WORKDIR /app

# Install latest npm and force install of corepack (necessary with node >=v25.0.0)
RUN npm install -g npm@latest corepack --force

# Enable Corepack and prepare Yarn version
RUN corepack enable

# Remove npm: it is not needed at runtime and ships its own vulnerable dependencies
RUN npm uninstall -g npm

# Copy the application code to the working directory
COPY package*.json yarn.lock .yarnrc.yml ./

# Install dependencies
RUN yarn install --immutable

# Create a non-root user
RUN addgroup -g 1001 -S appuser && \
    adduser -u 1001 -G appuser -S appuser

# Copy the rest of the application code to the working directory
# and set ownership to the non-root user
COPY --chown=1001:1001 . .


# Build the application
RUN yarn build

# Set ownership of all generated files to the non-root user
RUN chown -R 1001:1001 /app

# Switch to the non-root user by ID (not name)
USER 1001

# Set HOME environment variable to fix corepack cache issues
ENV HOME=/app

# Expose the port the app runs on
EXPOSE 3001

# Define the command to run the application
CMD ["node", "--import", "./public/sentryInit.js", "public/app.js"]
