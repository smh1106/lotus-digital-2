#!/bin/bash

# Lotus Digital - Local API Tunnel
# This script exposes your local API (localhost:8000) to the internet using Cloudflare Tunnel.

echo "--- Lotus Digital API Tunnel ---"

# 1. Check for cloudflared
if ! command -v cloudflared &> /dev/null; then
    if [ -f "./cloudflared" ] && [ -s "./cloudflared" ]; then
        echo "Cloudflared detected locally."
    else
        echo "Cloudflared not found. Downloading..."
        # Detect architecture
        ARCH=$(uname -m)
        URL=""
        if [[ "$ARCH" == "x86_64" ]]; then
            URL="https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64"
        elif [[ "$ARCH" == "aarch64" ]]; then
            URL="https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64"
        else
            echo "Unsupported architecture: $ARCH"
            exit 1
        fi

        # Download with curl or wget
        if command -v curl &> /dev/null; then
            curl -L "$URL" -o cloudflared
        elif command -v wget &> /dev/null; then
            wget -q "$URL" -O cloudflared
        else
            echo "Error: Neither curl nor wget found. Please install one."
            exit 1
        fi

        # Verify download
        if [ ! -s "./cloudflared" ]; then
            echo "Error: Download failed or file is empty."
            rm -f cloudflared
            exit 1
        fi

        chmod +x cloudflared
        echo "Cloudflared installed successfully."
    fi
    export PATH=$PATH:$(pwd)
else
    echo "Cloudflared detected in system path."
fi

# 2. Start the Tunnel
echo "Starting Tunnel for localhost:8000..."
echo "Your API will be available at the URL below (look for 'trycloudflare.com'):"
echo "----------------------------------------------------------------"

# Run cloudflared (using local binary if downloaded, or system binary)
if [ -f "./cloudflared" ]; then
    ./cloudflared tunnel --url http://localhost:8000
else
    cloudflared tunnel --url http://localhost:8000
fi
