#!/bin/sh
set -eu

mkdir -p /etc/nginx/certs /var/www/certbot /etc/letsencrypt

if [ -s /etc/letsencrypt/live/p.mouj.om/fullchain.pem ] && [ -s /etc/letsencrypt/live/p.mouj.om/privkey.pem ]; then
  ln -sfn /etc/letsencrypt/live/p.mouj.om/fullchain.pem /etc/nginx/certs/fullchain.pem
  ln -sfn /etc/letsencrypt/live/p.mouj.om/privkey.pem /etc/nginx/certs/privkey.pem
fi

if [ ! -s /etc/nginx/certs/fullchain.pem ] || [ ! -s /etc/nginx/certs/privkey.pem ]; then
  echo "TLS certificate missing at /etc/nginx/certs" >&2
  exit 1
fi

exec nginx -g "daemon off;"
