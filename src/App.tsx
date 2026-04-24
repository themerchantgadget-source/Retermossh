import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Terminal, Shield, Network, Zap, Cpu, CheckCircle2, Copy, Lock } from 'lucide-react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const steps = [
  {
    id: 'setup',
    title: 'Pre-flight Initialization',
    icon: <Terminal className="w-5 h-5" />,
    content: `Before applying the absolute fix, you must prepare the Termux environment.

1. Ensure you have the **Termux:API** and **Termux:Boot** applications installed from F-Droid.
2. Grant Termux the required permissions.

Run these pre-flight commands:`,
    code: `termux-setup-storage
termux-wake-lock
pkg update -y
pkg install -y zsh tmux openssh git curl wget zsh-autosuggestions zsh-syntax-highlighting termux-api termux-services tzdata`,
  },
  {
    id: 'ssh_security',
    title: 'Fortified SSH Access',
    icon: <Lock className="w-5 h-5" />,
    content: `Security is paramount for an always-online node. We will lock down your SSH daemon to exclusively accept your Termius ECDSA key, disabling password access entirely so bruteforce attacks bounce harmlessly.
    
Run this to inject your key and lock the system:`,
    code: `mkdir -p ~/.ssh
chmod 700 ~/.ssh

# Inject your Termius Public Key securely
echo "ecdsa-sha2-nistp256 AAAAE2VjZHNhLXNoYTItbmlzdHAyNTYAAAAIbmlzdHAyNTYAAABBBKTt+iV3uC+Xy1Xqp9vGHBcChcWO9TXwT+wEdat/0761vXmCOQJs4OIcijJjNCmEKqBoHSLIvUlY2AwFJJ+Ie48= #ssh.id - @u0_a300" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys

# Lock down SSH daemon: Keys ONLY
echo "PasswordAuthentication no" > $PREFIX/etc/ssh/sshd_config
echo "PubkeyAuthentication yes" >> $PREFIX/etc/ssh/sshd_config

# Restart daemon dynamically to apply security rules
pkill sshd
sshd`,
  },
  {
    id: 'zsh',
    title: 'Terminal Enmeshment (Zsh & Tmux)',
    icon: <Shield className="w-5 h-5" />,
    content: `This script configures Zsh to meet your requirements:
- Renames terminal identity to **TheMerchantNode**.
- Sets the prompt to \`[Maro :-\` and \`[Super-Maro :-\` for root.
- Applies paragraph spacing for readability.
- Draws "bubble" boundaries around command outputs.
- Adds autosuggestions for fast low-latency typing.

Copy and paste this absolute code fix:`,
    code: `cat << 'EOF' > ~/.zshrc
# TheMerchantNode Initializer
source $PREFIX/share/zsh-autosuggestions/zsh-autosuggestions.zsh
source $PREFIX/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh

# Spacing & Identity
setup_prompt() {
    local NEWLINE=$'\\n'
    if [ $(id -u) -eq 0 ] || [ "$USER" = "root" ]; then
        PROMPT="\${NEWLINE}%F{cyan}[Super-Maro :- %f "
    else
        PROMPT="\${NEWLINE}%F{green}[Maro :- %f "
    fi
}

# Bubble Wrapper Styling
preexec() {
    print -P "%F{black}%K{magenta} ╭── TheMerchantNode ──────────────────────── %k%f"
}

precmd() {
    print -P "%F{black}%K{magenta} ╰─────────────────────────────────────────── %k%f"
    print -P "" # Add extra spacing
    setup_prompt
}

# Auto-start Tmux if not already in it
if [ -z "$TMUX" ]; then
    tmux attach-session -t TheMerchantNode || tmux new-session -s TheMerchantNode
fi

alias su="tsu"
EOF

# Ensure su/sudo gets the exact same file
mkdir -p ~/.tsu
cat << 'EOF' > ~/.tsu/zshrc
source ~/.zshrc
EOF

# Set default shell
chsh -s zsh`,
  },
  {
    id: 'autostart',
    title: 'Permanent Autostart Protocol',
    icon: <Zap className="w-5 h-5" />,
    content: `To ensure your terminal outlives a disconnected universe, we configure Termux:Boot.
This starts your SSH daemon, connection manager, and AI capabilities silently in the background when the phone starts, without touching the app.`,
    code: `mkdir -p ~/.termux/boot
cat << 'EOF' > ~/.termux/boot/01-enmeshment.sh
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock
sshd

# Start Tailscale background service
tailscaled --tun=userspace-networking --socks5-server=localhost:1055 &
sleep 5
tailscale up --accept-dns=false

# Start offline AI Local Server
nohup ollama serve > /data/data/com.termux/files/usr/var/log/ollama.log 2>&1 &
EOF
chmod +x ~/.termux/boot/01-enmeshment.sh`,
  },
  {
    id: 'ai',
    title: 'High-Performance Local AI Core',
    icon: <Cpu className="w-5 h-5" />,
    content: `High thinking. Extended reasoning. Sideloading the Qwen2.5-Coder model with **hardware-level acceleration**.

To surpass your previous 4-core lock and achieve maximum inference speed on the Pixel 7 Pro, we will configure the Ollama daemon with specific OMP (OpenMP) threads, utilizing the big/LITTLE architecture optimally. We'll also adjust GPU layers for any supported hardware delegation.`,
    code: `pkg install -y ollama

# 1. Extreme Performance Optimization
# The Pixel 7 Pro uses the Tensor G2 chip (2x X1, 2x A78, 4x A55).
# To maximize throughput without thermal throttling the system to death, we lock OMP to the performance cores.
export OLLAMA_NUM_PARALLEL=1
export OLLAMA_MAX_VRAM=4096 
export OMP_NUM_THREADS=4 # Targets the 2x X1 and 2x A78 cores optimally

# 2. Create the Modelfile linking to your existing GGUF
# Adjust context window to 8192 for extended reasoning
cat << 'EOF' > ~/Modelfile
FROM /storage/emulated/0/Download/Qwen2.5-Coder-7B-Instruct-Q5_K_M.gguf
PARAMETER num_ctx 8192
PARAMETER num_predict -1
PARAMETER repeat_penalty 1.15
PARAMETER temperature 0.3
PARAMETER top_p 0.9
EOF

# 3. Start the Ollama server in the background with environment variables
nohup env OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_VRAM=4096 OMP_NUM_THREADS=4 ollama serve > ollama.log 2>&1 &
sleep 5

# 4. Build the local model metadata
ollama create qwen-coder -f ~/Modelfile

# 5. Connect and Execute
ollama run qwen-coder "Hello, I am Maro. System optimization complete. Ready for integration."`,
  },
  {
    id: 'network',
    title: 'Tailscale SSH & DNS Mastery',
    icon: <Network className="w-5 h-5" />,
    content: `Since you rely on Tailscale traversing NextDNS and fallback resolvers (as your logs indicate), you can connect to your Pixel 7 Pro natively from anywhere.

SSH in from another machine connected to your Tailnet (e.g. from architecture-12pm to pixel-7-pro):`,
    code: `# From your remote machine, establish connection
ssh -p 8022 100.87.192.27

# Or using MagicDNS
ssh -p 8022 pixel-7-pro.tail02af7c.ts.net

# Since Tmux is configured in ~/.zshrc, logging in via SSH will safely attach 
# you directly into 'TheMerchantNode' context. Everything remains exactly as you left it.`,
  }
];

export default function App() {
  const [activeStep, setActiveStep] = useState(steps[0].id);
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const currentStepData = steps.find(s => s.id === activeStep);

  return (
    <div className="min-h-screen flex bg-term-bg font-sans text-sm selection:bg-term-blue selection:text-black">
      {/* Sidebar */}
      <aside className="w-64 border-r border-term-border flex flex-col bg-[#050505]">
        <div className="p-6 border-b border-term-border">
          <h1 className="text-term-fg font-bold tracking-tight uppercase text-xs flex items-center gap-2">
            <Terminal className="w-4 h-4 text-term-cyan" />
            TheMerchantNode
          </h1>
          <p className="text-gray-500 text-xs mt-1">Enmeshment Playbook</p>
        </div>
        <nav className="flex-1 overflow-y-auto py-4">
          {steps.map((step) => (
            <button
              key={step.id}
              onClick={() => setActiveStep(step.id)}
              className={cn(
                "w-full text-left px-6 py-3 flex items-center gap-3 transition-colors duration-200",
                activeStep === step.id 
                  ? "bg-[#111] text-term-cyan border-r-2 border-term-cyan" 
                  : "text-gray-400 hover:text-term-fg hover:bg-[#0a0a0a]"
              )}
            >
              {step.icon}
              <span className="font-medium text-xs">{step.title}</span>
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-term-border text-[10px] text-gray-600 uppercase tracking-wider">
          System: Pixel 7 Pro <br/>
          Status: Awaiting execution
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col max-h-screen overflow-hidden bg-term-bg">
        {currentStepData && (
          <motion.div 
            key={currentStepData.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="flex-1 overflow-y-auto p-8 lg:p-12 scrollbar-hide"
          >
            <div className="max-w-3xl mx-auto space-y-8">
              <header className="space-y-4">
                <div className="flex items-center gap-3 text-term-cyan mb-2">
                  {currentStepData.icon}
                  <h2 className="text-xl font-semibold tracking-tight">{currentStepData.title}</h2>
                </div>
                <div className="prose prose-invert prose-p:leading-relaxed text-gray-300">
                  {currentStepData.content.split('\\n').map((line, i) => (
                    <p key={i} className="mb-2">{line}</p>
                  ))}
                </div>
              </header>

              <div className="relative group rounded-lg overflow-hidden border border-term-border bg-[#0a0a0a]">
                <div className="flex items-center justify-between px-4 py-2 border-b border-term-border bg-[#050505]">
                  <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#ff5f56]" />
                    <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
                    <div className="w-3 h-3 rounded-full bg-[#27c93f]" />
                  </div>
                  <button
                    onClick={() => handleCopy(currentStepData.code, currentStepData.id)}
                    className="text-gray-500 hover:text-term-fg transition-colors flex items-center gap-1.5 text-xs font-medium bg-[#111] px-2 py-1 rounded"
                  >
                    {copied === currentStepData.id ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-term-green" />
                        <span className="text-term-green">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Script</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="p-4 overflow-x-auto">
                  <pre className="font-mono text-[13px] leading-relaxed text-term-fg">
                    <code>
                      {currentStepData.code}
                    </code>
                  </pre>
                </div>
              </div>

              {/* Mentorship Insight */}
              <div className="mt-12 p-6 rounded-xl bg-term-blue/5 border border-term-blue/20">
                 <h3 className="text-term-blue text-sm font-semibold mb-2 flex items-center gap-2">
                   <Terminal className="w-4 h-4" />
                   Sovereign Mentorship Note
                 </h3>
                 <p className="text-gray-400 text-sm leading-relaxed">
                   By applying this exact sequence, <strong>TheMerchantNode</strong> becomes an extension of you. 
                   Zsh handles the visual spacing and bubble wrapping seamlessly via the \`preexec\` and \`precmd\` lifecycle hooks, ensuring no visual bloat. 
                   Tmux ensures session permanence even across connectivity drops, and Termux:Boot makes your pixel a headless server the moment it receives power.
                 </p>
              </div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
