#!/usr/bin/env bash
# Deploy from your Mac:   ./deploy.sh ~/Downloads/filmedbyshrey.pem  [owner-email]
# Packs this folder, uploads it to the server and (re)starts everything with Docker.
set -euo pipefail
KEY="${1:?Usage: ./deploy.sh /path/to/filmedbyshrey.pem [owner-email]}"
OWNER_EMAIL="${2:-}"
if [ -z "$OWNER_EMAIL" ] && [ ! -f .owner-created ]; then
  read -r -p "Owner email for the staff portal (Enter to skip): " OWNER_EMAIL
fi
HOST="${DEPLOY_HOST:-13.201.89.150}"
cd "$(dirname "$0")"
chmod 600 "$KEY"

USER_NAME=""
for u in ubuntu ec2-user admin; do
  if ssh -i "$KEY" -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10 -o BatchMode=yes "$u@$HOST" true 2>/dev/null; then USER_NAME=$u; break; fi
done
[ -n "$USER_NAME" ] || { echo "Can't SSH to $HOST. Check the key, and that the AWS security group allows port 22 from your IP."; exit 1; }
echo "==> Connected as $USER_NAME@$HOST"

TMP=$(mktemp -d)
tar --exclude node_modules --exclude .next --exclude '__pycache__' --exclude 'backend/var' --exclude 'backend/staticfiles' --exclude '.env' --exclude '*.pem' -czf "$TMP/app.tgz" .
scp -i "$KEY" "$TMP/app.tgz" "$USER_NAME@$HOST:/tmp/agency-app.tgz"
ssh -i "$KEY" "$USER_NAME@$HOST" "sudo mkdir -p /opt/agency && sudo chown \$(whoami) /opt/agency && \
  tar xzf /tmp/agency-app.tgz -C /opt/agency && rm /tmp/agency-app.tgz && \
  OWNER_EMAIL='$OWNER_EMAIL' bash /opt/agency/deploy/server-setup.sh"
rm -rf "$TMP"
[ -n "$OWNER_EMAIL" ] && touch .owner-created
echo "==> Done. Open http://$HOST  (staff portal: http://$HOST/staff/)"
