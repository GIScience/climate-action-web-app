#!/bin/sh
# Run by the nginx image's /docker-entrypoint.sh before nginx starts:
# writes the runtime configuration (env.js) from the container's environment.
set -eu

envsubst < /usr/share/nginx/html/assets/env.template.js > /usr/share/nginx/html/assets/env.js
