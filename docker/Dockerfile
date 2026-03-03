FROM node:22-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl iptables dnsutils git gosu \
    && rm -rf /var/lib/apt/lists/*

# Non-root user (Claude Code blocks root with --dangerously-skip-permissions)
RUN useradd -m -s /bin/bash claude

# Install Claude Code native binary as the claude user
USER claude
RUN curl -fsSL https://claude.ai/install.sh | bash
USER root

# Ensure claude binary is on PATH for all users
ENV PATH="/home/claude/.local/bin:$PATH"

WORKDIR /workspace
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]
CMD ["claude", "--dangerously-skip-permissions"]
