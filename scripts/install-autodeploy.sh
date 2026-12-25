#!/usr/bin/env bash
# Install automatic deploys for voxelbox.org on the web server.
#
# After this runs once, the server checks GitHub every 5 minutes and, when
# `main` has a new commit, copies the site into /var/www/voxelbox.org.
# Merging a pull request is then all it takes to go live.
#
#   curl -fsSL https://raw.githubusercontent.com/voxelbox-org/voxelbox.github.io/main/scripts/install-autodeploy.sh -o /tmp/vbx-autodeploy.sh
#   sudo bash /tmp/vbx-autodeploy.sh
#
# Safety:
#   - Never deletes anything from the site folder; it only adds and updates.
#   - Every file it overwrites is saved first to
#     /var/www/voxelbox.org/.backups/autodeploy-<time>/
#   - Repo-only folders (.git, .github, .claude, .backups, docs, scripts, tools, *.md)
#     and live data (assets/showcase-status/current.json) are never copied.
#   - Re-running this installer just updates it.
#
# Useful afterwards:
#   systemctl list-timers voxelbox-site-deploy.timer     # next run
#   journalctl -u voxelbox-site-deploy -n 50             # what it did
#   sudo systemctl start voxelbox-site-deploy            # deploy right now
#   sudo systemctl disable --now voxelbox-site-deploy.timer   # turn it off
set -euo pipefail

SITE_DIR="${SITE_DIR:-/var/www/voxelbox.org}"
REPO_URL="https://github.com/voxelbox-org/voxelbox.github.io.git"
STATE_DIR="/var/lib/voxelbox-site-deploy"

[ "$(id -u)" -eq 0 ] || { echo "Run with sudo." >&2; exit 1; }
[ -f "$SITE_DIR/index.html" ] || { echo "$SITE_DIR does not look like the site folder." >&2; exit 1; }

need=()
command -v git >/dev/null || need+=(git)
command -v rsync >/dev/null || need+=(rsync)
if [ ${#need[@]} -gt 0 ]; then
  echo "==> Installing ${need[*]}"
  apt-get update -qq && apt-get install -y -qq "${need[@]}"
fi

echo "==> Writing /usr/local/bin/voxelbox-site-deploy"
cat > /usr/local/bin/voxelbox-site-deploy <<DEPLOY
#!/usr/bin/env bash
# Publish the latest voxelbox-org/voxelbox.github.io main into $SITE_DIR.
set -euo pipefail
SITE_DIR="$SITE_DIR"
REPO_URL="$REPO_URL"
STATE_DIR="$STATE_DIR"
CHECKOUT="\$STATE_DIR/checkout"
mkdir -p "\$STATE_DIR"
exec 9>"\$STATE_DIR/lock"
flock -n 9 || { echo "Another deploy is running."; exit 0; }

if [ ! -d "\$CHECKOUT/.git" ]; then
  git clone --quiet --depth 1 --branch main "\$REPO_URL" "\$CHECKOUT"
else
  git -C "\$CHECKOUT" fetch --quiet --depth 1 origin main
  git -C "\$CHECKOUT" reset --quiet --hard FETCH_HEAD
fi
commit=\$(git -C "\$CHECKOUT" rev-parse HEAD)
if [ "\$commit" = "\$(cat "\$STATE_DIR/deployed" 2>/dev/null || true)" ] && [ "\${1:-}" != "--force" ]; then
  echo "Up to date at \$commit"
  exit 0
fi

stamp=\$(date +%Y%m%d-%H%M%S)
owner=\$(stat -c %U:%G "\$SITE_DIR")
rsync -rlt --checksum --chown="\$owner" --chmod=D755,F644 \\
  --backup --backup-dir="\$SITE_DIR/.backups/autodeploy-\$stamp" \\
  --exclude='.git/' --exclude='.github/' --exclude='.claude/' --exclude='.backups/' \\
  --exclude='/docs/' --exclude='/scripts/' --exclude='/tools/' \\
  --exclude='/assets/showcase-status/' --exclude='*.md' --exclude='.gitignore' \\
  --itemize-changes "\$CHECKOUT/" "\$SITE_DIR/" | sed 's/^/  /'
echo "\$commit" > "\$STATE_DIR/deployed"
echo "Deployed \$commit (overwritten files saved under .backups/autodeploy-\$stamp if any)"
DEPLOY
chmod 755 /usr/local/bin/voxelbox-site-deploy

echo "==> Installing systemd timer (every 5 minutes)"
cat > /etc/systemd/system/voxelbox-site-deploy.service <<'UNIT'
[Unit]
Description=Publish voxelbox.org from GitHub main
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/local/bin/voxelbox-site-deploy
UNIT
cat > /etc/systemd/system/voxelbox-site-deploy.timer <<'UNIT'
[Unit]
Description=Check GitHub for voxelbox.org changes every 5 minutes

[Timer]
OnBootSec=2min
OnUnitActiveSec=5min
Persistent=true

[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now voxelbox-site-deploy.timer >/dev/null

echo "==> First deploy"
/usr/local/bin/voxelbox-site-deploy
echo
echo "Done. The site now updates itself within 5 minutes of a merge to main."
