#!/bin/bash
# Mastermind Apex: Ultimate Launcher

MODEL_PATH="$HOME/brain.gguf"
SERVER_PATH="$HOME/mastermind_server.py"
LOG_PATH="$HOME/llama_server.log"

echo "============================================================"
echo "  MASTERMIND APEX: CORE INITIALIZATION"
echo "============================================================"

# 1. Check for model
if [ ! -f "$MODEL_PATH" ]; then
    echo "[X] ERROR: Model not found at $MODEL_PATH"
    echo "    Please ensure your GGUF is named 'brain.gguf' in your home folder."
    exit 1
fi

# 2. Kill existing sessions
tmux kill-session -t llamaserver 2>/dev/null
tmux kill-session -t mastermind 2>/dev/null

# 3. Launch Llama Server (The Brain)
echo "[*] Launching AI Core (Llama Server)..."
tmux new-session -d -s llamaserver "$HOME/llama.cpp-master/build/bin/llama-server -m $MODEL_PATH -c 8192 -t 6 --port 8080 --embedding > $LOG_PATH 2>&1"

# 4. Wait for health check
echo "[*] Waiting for AI Core to stabilize..."
MAX_RETRIES=30
COUNT=0
while ! curl -s http://localhost:8080/health | grep -q "ok"; do
    sleep 2
    COUNT=$((COUNT+1))
    if [ $COUNT -ge $MAX_RETRIES ]; then
        echo "[X] ERROR: AI Core failed to start. Check $LOG_PATH"
        exit 1
    fi
done
echo "[+] AI Core Online."

# 5. Launch FastAPI Backend
echo "[*] Starting Mastermind Apex Backend..."
tmux new-session -d -s mastermind "python $SERVER_PATH"

echo "============================================================"
echo "  SUCCESS: MASTERMIND APEX IS LIVE"
echo "  URL: http://localhost:3000"
echo "============================================================"
