#!/bin/bash
set -e

# ── Network Lockdown ─────────────────────────────────────────────
# Only allow outbound HTTPS to Anthropic API domains + npm registry.
# Everything else is blocked.

ALLOWED_DOMAINS=(
  "api.anthropic.com"
  "console.anthropic.com"
  "statsig.anthropic.com"
  "sentry.io"
  "registry.npmjs.org"
)

# Append any extra domains from the environment variable
if [ -n "$EXTRA_ALLOWED_DOMAINS" ]; then
  IFS=',' read -ra EXTRA <<< "$EXTRA_ALLOWED_DOMAINS"
  ALLOWED_DOMAINS+=("${EXTRA[@]}")
fi

echo "Resolving allowed domains..."
ALLOWED_IPS=""
for domain in "${ALLOWED_DOMAINS[@]}"; do
  ips=$(dig +short "$domain" 2>/dev/null | grep -E '^[0-9]' || true)
  for ip in $ips; do
    ALLOWED_IPS="$ALLOWED_IPS $ip"
    echo "  $domain -> $ip"
  done
done

# Default policy: drop all outbound
iptables -P OUTPUT DROP

# Allow loopback
iptables -A OUTPUT -o lo -j ACCEPT

# Allow DNS (needed for initial resolution and Claude Code startup)
iptables -A OUTPUT -p udp --dport 53 -j ACCEPT
iptables -A OUTPUT -p tcp --dport 53 -j ACCEPT

# Allow established/related connections
iptables -A OUTPUT -m state --state ESTABLISHED,RELATED -j ACCEPT

# Allow HTTPS to whitelisted IPs
for ip in $ALLOWED_IPS; do
  iptables -A OUTPUT -d "$ip" -p tcp --dport 443 -j ACCEPT
done

echo ""
echo "Network locked down. Only Anthropic + npm registry allowed."
echo "Starting: $@"
echo ""

# Give the non-root user ownership of mounted volumes
# May fail on Windows (NTFS volumes don't support Unix ownership) — non-fatal
chown -R claude:claude /home/claude/.claude /home/claude/.claude.json /home/claude/.npmrc /workspace 2>/dev/null || true

# Drop from root to non-root user for Claude Code
exec gosu claude "$@"
