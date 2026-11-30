#!/bin/bash

set -e

TEMPLATE=/etc/nginx/nginx.conf.template
CONFIG_DIR=/var/config/nginx
FINAL_CONF=$CONFIG_DIR/nginx.conf

# The token that the proxy presents to the Longhorn REST API, a projected
# ServiceAccount token that the kubelet replaces before it expires.
API_TOKEN_FILE=${LONGHORN_API_TOKEN_FILE:-/var/run/secrets/longhorn.io/api/token}
API_TOKEN_POLL_SECONDS=${LONGHORN_API_TOKEN_POLL_SECONDS:-60}
# Included by the template.
API_AUTH_CONF=$CONFIG_DIR/api-auth.conf

export LONGHORN_UI_WORKER_SHUTDOWN_TIMEOUT=${LONGHORN_UI_WORKER_SHUTDOWN_TIMEOUT:-30m}

# Writes the directive that sends the given token to the Longhorn REST API in
# place of any Authorization header of the client. Refuses a value that is
# not a token, so that the file content cannot add directives.
render_api_auth() {
    local token=$1

    [[ $token =~ ^[A-Za-z0-9._-]+$ ]] || return 1
    (umask 077 && printf 'proxy_set_header Authorization "Bearer %s";\n' "$token" > "$API_AUTH_CONF.tmp") || return 1
    mv "$API_AUTH_CONF.tmp" "$API_AUTH_CONF"
}

# Nginx reads the token only when it loads its configuration, so reload it
# whenever the file content changes. A token that cannot be used leaves the
# last good one in place.
watch_api_token() {
    local loaded=$1 last_read=$1 token

    set +e
    while sleep "$API_TOKEN_POLL_SECONDS"; do
        token=$(cat "$API_TOKEN_FILE" 2>/dev/null)
        [ "$token" = "$last_read" ] && continue
        last_read=$token
        [ "$token" = "$loaded" ] && continue
        if ! render_api_auth "$token"; then
            echo "Longhorn API token in $API_TOKEN_FILE is empty or malformed, keeping the previous one" >&2
            continue
        fi
        if nginx -c $FINAL_CONF -t -q && nginx -c $FINAL_CONF -s reload; then
            loaded=$token
            echo "Longhorn API token changed, reloaded nginx"
        else
            # Read the file again at the next round.
            last_read=$loaded
            echo "Failed to reload nginx with the new Longhorn API token, retrying" >&2
        fi
    done
    echo "Stopped watching the Longhorn API token in $API_TOKEN_FILE" >&2
}

mkdir -p $CONFIG_DIR
cp -r /etc/nginx/* $CONFIG_DIR

# Detect IPv6 only
if ip -6 addr show scope global | grep -q inet6; then
    echo "IPv6 detected, enabling IPv6 listen on port ${LONGHORN_UI_PORT}"
    export IPV6_LISTEN="listen [::]:${LONGHORN_UI_PORT};"
else
    echo "No IPv6 address detected, running in IPv4-only mode..."
    export IPV6_LISTEN=""
fi

# Generate Nginx config dynamically
envsubst '${LONGHORN_MANAGER_IP},${LONGHORN_UI_PORT},${IPV6_LISTEN},${LONGHORN_UI_WORKER_SHUTDOWN_TIMEOUT}' \
    < $TEMPLATE > $FINAL_CONF

if [ -e "$API_TOKEN_FILE" ]; then
    # The watcher would stop at once with an interval that sleep refuses.
    if ! [[ $API_TOKEN_POLL_SECONDS =~ ^[1-9][0-9]*$ ]]; then
        echo "LONGHORN_API_TOKEN_POLL_SECONDS is not a number of seconds: $API_TOKEN_POLL_SECONDS" >&2
        exit 1
    fi
    API_TOKEN=$(cat "$API_TOKEN_FILE")
    if ! render_api_auth "$API_TOKEN"; then
        echo "Longhorn API token in $API_TOKEN_FILE is empty or malformed" >&2
        exit 1
    fi
    echo "Presenting the token in $API_TOKEN_FILE to the Longhorn API"
    watch_api_token "$API_TOKEN" &
    unset API_TOKEN
else
    # Deployed without a token: forward requests as they arrive.
    echo "No Longhorn API token in $API_TOKEN_FILE, forwarding requests without one"
    : > "$API_AUTH_CONF"
fi

# Start Nginx
exec nginx -c $FINAL_CONF -g 'daemon off;'
