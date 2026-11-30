# syntax=docker/dockerfile:1
# check=error=true

# This Dockerfile is designed for production, not development. Use with Kamal or build'n'run by hand:
# docker build -t server .
# docker run -d -p 80:80 -e RAILS_MASTER_KEY=<value from config/master.key> --name server server

# For a containerized dev environment, see Dev Containers: https://guides.rubyonrails.org/getting_started_with_devcontainer.html

# Make sure RUBY_VERSION matches the Ruby version in .ruby-version
ARG RUBY_VERSION=3.3.6
FROM docker.io/library/ruby:$RUBY_VERSION-slim AS base

# Rails app lives here
WORKDIR /rails

# Install base packages
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y curl libjemalloc2 libvips postgresql-client && \
    ln -s /usr/lib/$(uname -m)-linux-gnu/libjemalloc.so.2 /usr/local/lib/libjemalloc.so && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Set production environment variables and enable jemalloc for reduced memory usage and latency.
ENV RAILS_ENV="production" \
    BUNDLE_DEPLOYMENT="1" \
    BUNDLE_PATH="/usr/local/bundle" \
    BUNDLE_WITHOUT="development" \
    LD_PRELOAD="/usr/local/lib/libjemalloc.so"

# Throw-away build stage to reduce size of final image
FROM base AS build

# Node version used to build the ActiveAdmin Tailwind stylesheet (match local v24.x).
ARG NODE_MAJOR=24

# Install packages needed to build gems and the ActiveAdmin CSS (Node.js).
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y \
      build-essential git libpq-dev libyaml-dev pkg-config ca-certificates gnupg && \
    mkdir -p /etc/apt/keyrings && \
    curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key \
      | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg && \
    echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_$NODE_MAJOR.x nodistro main" \
      > /etc/apt/sources.list.d/nodesource.list && \
    apt-get update -qq && \
    apt-get install --no-install-recommends -y nodejs && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Install application gems. There are no vendored gems in this application;
# copying an optional vendor directory makes remote Docker builds fail when it
# is absent from the build context.
COPY server/Gemfile server/Gemfile.lock ./

RUN bundle install && \
    rm -rf ~/.bundle/ "${BUNDLE_PATH}"/ruby/*/cache "${BUNDLE_PATH}"/ruby/*/bundler/gems/*/.git && \
    # -j 1 disable parallel compilation to avoid a QEMU bug: https://github.com/rails/bootsnap/issues/495
    bundle exec bootsnap precompile -j 1 --gemfile

# Install JS deps and build the ActiveAdmin Tailwind stylesheet.
COPY server/package.json server/package-lock.json ./
RUN npm ci

# Install frontend deps separately so the React storefront can be built into
# this Rails image and served from the same origin as the API.
COPY house/package.json house/package-lock.json /tmp/house/
RUN cd /tmp/house && npm ci

# Copy application code
COPY server/ .
COPY house/ /tmp/house/

# Build ActiveAdmin CSS and the React storefront. The built frontend is served
# from Rails' public directory; neither Node dependency tree is needed at runtime.
RUN npm run build:css && \
    cd /tmp/house && npm run build -- --outDir /rails/public/storefront --emptyOutDir && \
    rm -rf /rails/node_modules /tmp/house

# Precompile bootsnap code for faster boot times.
# -j 1 disable parallel compilation to avoid a QEMU bug: https://github.com/rails/bootsnap/issues/495
RUN bundle exec bootsnap precompile -j 1 app/ lib/

# Precompile assets without embedding runtime secrets in the image. Rails loads
# the production environment during this step, so satisfy its validations with
# non-sensitive build-only values. Render supplies the real values at runtime.
RUN SECRET_KEY_BASE_DUMMY=1 \
    APP_HOST=build.example.com \
    FRONTEND_URL=https://build.example.com \
    BACKEND_URL=https://api.build.example.com \
    CORS_ORIGINS=https://build.example.com \
    DATABASE_URL=postgresql://build:build@localhost:5432/build \
    REDIS_URL=redis://localhost:6379/1 \
    DEVISE_JWT_SECRET_KEY=build_only_jwt_secret \
    WOMPI_PUBLIC_KEY=build_only_public_key \
    WOMPI_INTEGRITY_KEY=build_only_integrity_key \
    WOMPI_EVENT_SECRET=build_only_event_secret \
    WOMPI_FAKE_MODE=false \
    ./bin/rails assets:precompile




# Final stage for app image
FROM base

# Run and own only the runtime files as a non-root user for security
RUN groupadd --system --gid 1000 rails && \
    useradd rails --uid 1000 --gid 1000 --create-home --shell /bin/bash
USER 1000:1000

# Copy built artifacts: gems, application
COPY --chown=rails:rails --from=build "${BUNDLE_PATH}" "${BUNDLE_PATH}"
COPY --chown=rails:rails --from=build /rails /rails

# Entrypoint prepares the database.
ENTRYPOINT ["/rails/bin/docker-entrypoint"]

# Start server via Thruster by default, this can be overwritten at runtime
EXPOSE 80
CMD ["./bin/thrust", "./bin/rails", "server"]
