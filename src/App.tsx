import React from 'react';

const chunks = [
  {
    title: "CHUNK 1: IMMORTAL AUTOSTART",
    description: "Sets tailscale, sshd, and AI to start at boot before opening termux.",
    code: `mkdir -p ~/.termux/boot
cat << 'EOF' > ~/.termux/boot/00-enmeshment.sh
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock
sshd
tailscaled &
ollama serve &
EOF
chmod +x ~/.termux/boot/00-enmeshment.sh`
  },
  {
    title: "CHUNK 2: SECURE SSH LOCKDOWN",
    description: "Secures SSH with your ECDSA key and disables password authentication.",
    code: `mkdir -p ~/.ssh
chmod 700 ~/.ssh

echo "ecdsa-sha2-nistp256 AAAAE2VjZHNhLXNoYTItbmlzdHAyNTYAAAAIbmlzdHAyNTYAAABBBKTt+iV3uC+Xy1Xqp9vGHBcChcWO9TXwT+wEdat/0761vXmCOQJs4OIcijJjNCmEKqBoHSLIvUlY2AwFJJ+Ie48= #ssh.id - @u0_a300" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys

echo "PasswordAuthentication no" > $PREFIX/etc/ssh/sshd_config
echo "PubkeyAuthentication yes" >> $PREFIX/etc/ssh/sshd_config
pkill sshd
sshd`
  },
  {
    title: "CHUNK 3: TMUX & AI COGNITION BASE (OPTIMIZED)",
    description: "Configures session persistence and prepares Qwen with extreme hardware constraints for the Tensor G2.",
    code: `cat << 'EOF' > ~/.tmux.conf
set -g status off
set -g mouse on
set -g history-limit 999999
set -g default-terminal "tmux-256color"
set -g update-environment "SSH_CLIENT SSH_CONNECTION XDG_RUNTIME_DIR"
EOF

cat << 'EOF' > ~/Sovereign.Modelfile
FROM /storage/emulated/0/Download/Qwen2.5-Coder-7B-Instruct-Q5_K_M.gguf
SYSTEM "Provide ONLY the highly efficient exact Linux shell command the user wants based on input. No markdown."
PARAMETER temperature 0.1
PARAMETER num_ctx 4096
PARAMETER num_predict 256
EOF

# Kill previous instances
pkill ollama
sleep 2

# Hardware optimized spin up
# Pixel 7 Pro Tensor G2 (2x X1, 2x A78, 4x A55)
# Lock OMP to the 4 performance cores for fastest response.
export OLLAMA_NUM_PARALLEL=1
export OLLAMA_MAX_VRAM=4096 
export OMP_NUM_THREADS=4

nohup env OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_VRAM=4096 OMP_NUM_THREADS=4 ollama serve > /dev/null 2>&1 &
nohup /data/data/com.termux/files/usr/bin/sh -c 'sleep 5 && ollama create Sovereign-Qwen -f ~/Sovereign.Modelfile' >/dev/null 2>&1 &`
  },
  {
    title: "CHUNK 4: ZSH CORE & HISTORY",
    description: "Initializes ZSH and history caching.",
    code: `apt install -y jq zsh-autosuggestions >/dev/null 2>&1

cat << 'EOT' > ~/.zshrc
if [[ -z "$TMUX" ]]; then exec tmux new-session -A -s TheMerchantNode; fi

HISTFILE=~/.zsh_history; HISTSIZE=999999; SAVEHIST=999999
setopt append_history share_history hist_ignore_all_dups

if [[ -f $PREFIX/share/zsh-autosuggestions/zsh-autosuggestions.zsh ]]; then
    source $PREFIX/share/zsh-autosuggestions/zsh-autosuggestions.zsh
    ZSH_AUTOSUGGEST_HIGHLIGHT_STYLE="fg=242"
    ZSH_AUTOSUGGEST_STRATEGY=(history completion)
fi
EOT`
  },
  {
    title: "CHUNK 5: AI AUTOCOMPLETE SCRIPT",
    description: "Appends the Ctrl+Space AI completion shortcut.",
    code: `cat << 'EOT' >> ~/.zshrc
function _ai_autocomplete() {
    local text="$BUFFER"
    if [[ -n "$text" ]]; then
        zle -M "⚡ TheMerchantNode AI Analyzing..."
        local resp=$(curl -s -X POST http://127.0.0.1:11434/api/generate -d "{\\"model\\": \\"Sovereign-Qwen\\", \\"prompt\\": \\"Complete this command: \${text}\\", \\"stream\\": false}" | jq -r '.response' 2>/dev/null)
        if [[ -n "$resp" && "$resp" != "null" ]]; then
            BUFFER="$resp"
            CURSOR=\${#BUFFER}
        fi
    fi
    zle reset-prompt
}
zle -N _ai_autocomplete
bindkey '^@' _ai_autocomplete
EOT`
  },
  {
    title: "CHUNK 6: UI BUBBLES",
    description: "Appends the precmd/preexec hooks for terminal spacing.",
    code: `cat << 'EOT' >> ~/.zshrc
autoload -U colors && colors
if [[ $(id -u) == 0 ]]; then
    USER_TAG="%K{160}%F{255} [Super-Maro :- %f%k"; BUBBLE="%F{160}"
else
    USER_TAG="%K{24}%F{255} [ Maro :- %f%k"; BUBBLE="%F{68}"
fi

FIRST_CMD_RUN=0
precmd() {
    if [[ \$FIRST_CMD_RUN -eq 1 ]]; then
        print -P "\${BUBBLE}╰────────────────────────────────────────────────╯%f\\n\\n\\n"
    fi
    FIRST_CMD_RUN=1
    print -P "\${BUBBLE}╭──%f \${USER_TAG} %F{250}TheMerchantNode%f"
}

preexec() { print -P "\${BUBBLE}├───── %f%F{242}OUTPUT%f" }
PROMPT="\${BUBBLE}│%f "
EOT`
  },
  {
    title: "CHUNK 7: ROOT SYMMETRY & RELOAD",
    description: "Applies it to root / su sessions and restarts ZSH.",
    code: `mkdir -p ~/.sush
ln -sf ~/.zshrc ~/.sush/.zshrc 
ln -sf ~/.zsh_history ~/.sush/.zsh_history

echo "[*] ENMESHMENT COMPLETE. EXECUTING ZSH RELOAD..."
exec zsh`
  }
];

export default function App() {
  return (
    <div className="min-h-screen bg-black text-[#d4d4d4] font-mono p-4 sm:p-8 lg:p-12">
      <div className="max-w-4xl mx-auto space-y-12">
        <header className="border-b border-[#333] pb-6 mb-8">
          <h1 className="text-xl sm:text-2xl font-bold text-[#4ec9b0] mb-2">THEMERCHANTNODE : ABSOLUTE TEXT PLAYBOOK</h1>
          <p className="text-[#9cdcfe] text-sm leading-relaxed">
            Your terminal hung because pasting a massive multi-line <code>cat &lt;&lt; EOF</code> script overburdens Android's internal PTY buffer. <br/>
            I have stripped away all apps, interfaces, and bloat. <br/>
            Below is your exact, optimized code divided into 7 lightweight, paste-safe chunks. Copy and execute them one by one.
          </p>
        </header>

        {chunks.map((chunk, index) => (
          <section key={index} className="space-y-4">
            <div>
              <h2 className="text-[#c586c0] font-semibold text-base uppercase tracking-wider">
                {chunk.title}
              </h2>
              <p className="text-[#6a9955] text-sm mt-1">
                // {chunk.description}
              </p>
            </div>
            
            <div className="bg-[#1e1e1e] border border-[#333] rounded px-4 py-3 overflow-x-auto text-[13px] leading-relaxed">
              <pre>
                <code>{chunk.code}</code>
              </pre>
            </div>
          </section>
        ))}
        
        <footer className="pt-8 border-t border-[#333] text-xs text-[#6a9955]">
           [*] System optimized for raw clipboard ingestion. No artifacts. No UI bloat.
        </footer>
      </div>
    </div>
  );
}
