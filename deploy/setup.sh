#!/usr/bin/env bash
# Set up (or re-check) the portfolio on our Ubuntu server, which already runs
# other apps behind nginx. Run from the cloned repo:
#
#   sudo bash deploy/setup.sh
#
# What it touches, and nothing else:
#   - Node.js 22 (installed only if node is missing or older; our other apps are Python)
#   - /etc/ndibrain.env and the systemd service "ndibrain" (app on 127.0.0.1:$PORT)
#   - /etc/nginx/sites-available/ndibrainwebje + its link in sites-enabled
#   - a Let's Encrypt certificate for ndibrainwebje.com and www (certbot --nginx,
#     which edits only that one site file)
# Other nginx sites are never edited. The nginx config is tested before every
# reload; if the test fails, our file is removed again and nginx is not reloaded.
# Safe to run again (e.g. once DNS points to the server, to get HTTPS).
set -euo pipefail

DOMAIN="${DOMAIN:-ndibrainwebje.com}"
PORT="${PORT:-3100}"
SERVICE=ndibrain
SITE=/etc/nginx/sites-available/ndibrainwebje
LINK=/etc/nginx/sites-enabled/ndibrainwebje
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [[ $EUID -ne 0 ]]; then echo "Run it with sudo: sudo bash deploy/setup.sh" >&2; exit 1; fi
APP_USER="${SUDO_USER:-$(stat -c %U "$APP_DIR")}"
step() { printf '\n\033[1;33m== %s\033[0m\n' "$*"; }
fail() { echo "STOPPED: $*" >&2; exit 1; }

step "Checks"
command -v nginx >/dev/null || fail "nginx is not installed; this script expects the existing nginx."
nginx -t 2>/dev/null || fail "nginx's current configuration already fails 'nginx -t'. Fix that first; nothing was changed."
# Port: free, or already ours.
owner="$(ss -ltnpH "( sport = :$PORT )" 2>/dev/null || true)"
if [[ -n "$owner" ]] && ! systemctl is-active --quiet $SERVICE; then
  fail "port $PORT is used by another program: $owner  (run again with: sudo PORT=<free port> bash deploy/setup.sh)"
fi
# Domain: not already claimed by another nginx site.
others="$(grep -rlsE "server_name[^;]*\b${DOMAIN//./\\.}\b" /etc/nginx/sites-enabled/ /etc/nginx/conf.d/ | grep -v "ndibrainwebje$" || true)"
[[ -z "$others" ]] || fail "$DOMAIN is already named in: $others"
echo "nginx OK, port $PORT free, $DOMAIN not used by another site."

step "Node.js 22"
if ! command -v node >/dev/null || (( $(node -p 'process.versions.node.split(".")[0]') < 22 )); then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
node -v

step "Building the site as $APP_USER"
sudo -u "$APP_USER" -H bash -c "cd '$APP_DIR' && npm ci --no-audit --no-fund && npm run build"

step "Service $SERVICE on 127.0.0.1:$PORT"
# Keep settings added by hand (SMTP_URL, ENQUIRY_TO…); rewrite only the ones managed here.
extra="$(grep -vE '^(NODE_ENV|PORT|HOST|SITE_URL)=' /etc/$SERVICE.env 2>/dev/null || true)"
{
  echo "NODE_ENV=production"
  echo "PORT=$PORT"
  echo "HOST=127.0.0.1"
  echo "SITE_URL=https://$DOMAIN"
  [[ -n "$extra" ]] && echo "$extra"
  # Admins of the dashboard (/admin/email?action=login); edit the list in this file.
  grep -q '^ADMIN_EMAILS=' <<<"$extra" || echo "ADMIN_EMAILS=yvesdylane24@gmail.com,ndibrain22@gmail.com"
} > /etc/$SERVICE.env
chmod 600 /etc/$SERVICE.env
cat > /etc/systemd/system/$SERVICE.service <<EOF
[Unit]
Description=NDI BRAIN WEBJE portfolio ($DOMAIN)
After=network.target

[Service]
Type=simple
User=$APP_USER
WorkingDirectory=$APP_DIR
EnvironmentFile=/etc/$SERVICE.env
ExecStart=$(command -v node) dist/main.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable $SERVICE >/dev/null
systemctl restart $SERVICE
code=000
for _ in $(seq 1 20); do
  code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/" || true)"
  [[ "$code" == 200 ]] && break
  sleep 1
done
[[ "$code" == 200 ]] || fail "the app did not answer on port $PORT (HTTP $code). Logs: journalctl -u $SERVICE -n 50"
echo "The app answers on 127.0.0.1:$PORT."

step "nginx site for $DOMAIN"
if [[ -f "$SITE" ]] && grep -q 'managed by Certbot' "$SITE"; then
  # HTTPS already set up by an earlier run: keep certbot's file, only make sure the port is current.
  sed -i -E "s#proxy_pass http://127\.0\.0\.1:[0-9]+;#proxy_pass http://127.0.0.1:$PORT;#" "$SITE"
  # Dashboard image uploads need more than nginx's default 1 MB.
  sed -i -E "s#client_max_body_size [0-9]+m;#client_max_body_size 400m;#" "$SITE"
else
  cat > "$SITE" <<EOF
# NDI BRAIN WEBJE portfolio — written by deploy/setup.sh
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    # Dashboard image uploads (the public enquiry form is limited by the app itself).
    client_max_body_size 400m;

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}

server {
    listen 80;
    listen [::]:80;
    server_name www.$DOMAIN;
    return 301 https://$DOMAIN\$request_uri;
}
EOF
fi
ln -sf "$SITE" "$LINK"
if ! nginx -t; then
  rm -f "$LINK"
  fail "nginx rejected the new site; it was removed again and nginx was not reloaded. Your other sites are unchanged."
fi
systemctl reload nginx
echo "nginx reloaded; the other sites were not edited."

step "HTTPS"
IP="$(curl -s -4 https://ifconfig.me || true)"
DNS="$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}' || true)"
DNSW="$(getent ahostsv4 "www.$DOMAIN" | awk 'NR==1{print $1}' || true)"
if grep -q 'managed by Certbot' "$SITE"; then
  echo "Certificate already in place: https://$DOMAIN"
elif [[ -n "$IP" && "$DNS" == "$IP" && "$DNSW" == "$IP" ]]; then
  command -v certbot >/dev/null || apt-get install -y certbot python3-certbot-nginx
  certbot --nginx --cert-name "$DOMAIN" -d "$DOMAIN" -d "www.$DOMAIN" --redirect --non-interactive --agree-tos --register-unsafely-without-email --keep-until-expiring
  nginx -t && systemctl reload nginx
  echo "Live: https://$DOMAIN"
else
  cat <<EOF
DNS does not point here yet ($DOMAIN -> ${DNS:-nothing}, www -> ${DNSW:-nothing}; this server is ${IP:-unknown}).
  1. In Vercel > Domains > $DOMAIN > DNS Records, add:
       A   @     ${IP:-<the server public IP>}
       A   www   ${IP:-<the server public IP>}
     and remove any other A, ALIAS or CNAME records for @ and www.
  2. When those resolve (check: getent hosts $DOMAIN), run this script again:
       sudo bash deploy/setup.sh
     It will then get the HTTPS certificate.
EOF
fi

echo
echo "To publish later changes:  bash deploy/update.sh"
