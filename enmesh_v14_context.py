import urllib.request
import json
import subprocess
import os
import sys
import re
import time
import shutil

# --- V14 Configuration ---
API_URL = "http://127.0.0.1:8080/v1/chat/completions"
HEALTH_URL = "http://127.0.0.1:8080/health"
LLAMA_SERVER_COMMAND = "~/llama.cpp-master/build/bin/llama-server -m ~/brain.gguf -c 2048 -t 4 --port 8080 > ~/llama_server.log 2>&1"
TMUX_SESSION_NAME = "llamaserver"

# --- Color Codes ---
COLOR_RESET = "\033[0m"
COLOR_USER = "\033[1;34m"
COLOR_AI = "\033[1;32m"
COLOR_SYS = "\033[1;33m"
COLOR_CMD = "\033[1;31m"
COLOR_SUCCESS = "\033[1;32m"
COLOR_WARNING = "\033[1;31m"
COLOR_ERROR = "\033[1;91m"

# --- V14 System Prompt ---
SYSTEM_PROMPT = """You are Mastermind, an autonomous AI agent in a Termux terminal. You have unrestricted shell access. Your goal is to achieve the user's objective by executing shell commands.

CRITICAL INSTRUCTIONS:
1.  **Analyze**: Break the user's request into single, executable steps.
2.  **Execute**: Formulate ONE `bash` command for the next step.
3.  **Format**: You MUST wrap the command in a `bash` markdown block. Example:
    ```bash
    ls -l
    ```
4.  **@NITEM**: Each command runs in a NEW shell. `cd` does NOT persist. Use absolute paths or chain commands like `cd dir && ls`.
5.  **Await**: Analyze the output you receive before formulating the next command.
6.  **Repeat**: Continue until the objective is complete.
7.  **Answer**: Provide the final answer without a markdown block.
"""

def is_server_running():
    """Checks if the llama-server is responsive."""
    try:
        with urllib.request.urlopen(HEALTH_URL, timeout=2) as response:
            if response.status == 200:
                return True
    except Exception:
        return False
    return False

def ensure_server_is_running():
    """V13 GUARDIAN PROTOCOL: Checks for the server and starts it if it's not running."""
    print(f"{COLOR_SYS}[*] Guardian Protocol: Checking AI core status...{COLOR_RESET}")
    if is_server_running():
        print(f"{COLOR_SUCCESS}[+] AI core is online.{COLOR_RESET}")
        return

    print(f"{COLOR_WARNING}[!] AI core is offline. Attempting to launch...{COLOR_RESET}")
    try:
        # Check if tmux is installed
        if not shutil.which("tmux"):
            print(f"{COLOR_ERROR}[X] CRITICAL FAILURE: `tmux` is not installed.{COLOR_RESET}")
            print(f"{COLOR_SYS}Please run `pkg install tmux`.{COLOR_RESET}")
            sys.exit(1)

        # Check for model and binary
        model_path = os.path.expanduser("~/brain.gguf")
        server_bin = os.path.expanduser("~/llama.cpp-master/build/bin/llama-server")
        
        if not os.path.exists(model_path):
            print(f"{COLOR_ERROR}[X] CRITICAL FAILURE: Model file not found at {model_path}.{COLOR_RESET}")
            sys.exit(1)
            
        if not os.path.exists(server_bin):
            print(f"{COLOR_ERROR}[X] CRITICAL FAILURE: `llama-server` binary not found at {server_bin}.{COLOR_RESET}")
            sys.exit(1)

        # Kill any old, dead sessions
        subprocess.run(f"tmux kill-session -t {TMUX_SESSION_NAME}", shell=True, capture_output=True)
        # Start new session
        start_command = f"tmux new-session -d -s {TMUX_SESSION_NAME} '{LLAMA_SERVER_COMMAND}'"
        subprocess.run(start_command, shell=True, check=True)
        
        print(f"{COLOR_SYS}[*] AI core is starting in the background. Please wait...{COLOR_RESET}")
        for i in range(15): # Wait up to 15 seconds
            time.sleep(1)
            if is_server_running():
                print(f"{COLOR_SUCCESS}[+] AI core successfully launched and is now online.{COLOR_RESET}")
                return
        
        print(f"{COLOR_ERROR}[X] CRITICAL FAILURE: AI core failed to start after 15 seconds.{COLOR_RESET}")
        print(f"{COLOR_SYS}Check the log with: cat ~/llama_server.log{COLOR_RESET}")
        sys.exit(1)

    except (FileNotFoundError, subprocess.CalledProcessError):
        print(f"{COLOR_ERROR}[X] CRITICAL FAILURE: `tmux` is not installed or server command failed.{COLOR_RESET}")
        print(f"{COLOR_SYS}Please run `pkg install tmux` and ensure your model path is correct.{COLOR_RESET}")
        sys.exit(1)

def chat_with_local_ai(messages):
    # V14: Auto-prune context to prevent 400 Bad Request
    while len(messages) > 10:
        messages.pop(1) # Keep system prompt, remove oldest messages
        
    data = {"messages": messages, "temperature": 0.0, "max_tokens": 1500}
    req = urllib.request.Request(API_URL, data=json.dumps(data).encode('utf-8'), headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req) as response:
            return json.loads(response.read().decode('utf-8'))['choices'][0]['message']['content']
    except Exception as e:
        return f"API ERROR: {e}"

def main():
    os.system('clear')
    print(f"{COLOR_SYS}{'='*60}{COLOR_RESET}")
    print(f"{COLOR_SYS}  MASTERMIND V14: CONTEXT MANAGEMENT{COLOR_RESET}")
    print(f"{COLOR_SYS}{'='*60}{COLOR_RESET}")
    
    ensure_server_is_running()
    
    print(f"{COLOR_SYS}{'='*60}{COLOR_RESET}")
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    try:
        while True:
            user_input = input(f"\n{COLOR_USER}Operator:{COLOR_RESET} > ")
            if user_input.lower() in ['exit', 'quit']: break
            if not user_input.strip(): continue
            messages.append({"role": "user", "content": user_input})
            while True:
                print(f"{COLOR_SYS}[Thinking...]{COLOR_RESET}", end="\r", flush=True)
                response = chat_with_local_ai(messages)
                print(" " * 20, end="\r")
                cmd_match = re.search(r"```bash\n(.*?)\n```", response, re.DOTALL)
                if cmd_match:
                    command = cmd_match.group(1).strip()
                    print(f"{COLOR_AI}Mastermind executing:{COLOR_RESET} {COLOR_CMD}{command}{COLOR_RESET}")
                    try:
                        cmd_output = subprocess.check_output(command, shell=True, stderr=subprocess.STDOUT, text=True, timeout=90)
                    except subprocess.CalledProcessError as e:
                        cmd_output = f"Command failed with exit code {e.returncode}:\n{e.output}"
                    except Exception as e:
                        cmd_output = f"Execution error: {str(e)}"
                    if not cmd_output.strip():
                        cmd_output = "[Command executed successfully with no output.]"
                    print(f"{COLOR_SYS}[Output captured. Analyzing...]{COLOR_RESET}")
                    messages.append({"role": "assistant", "content": response})
                    messages.append({"role": "user", "content": f"COMMAND OUTPUT:\n---\n{cmd_output}\n---\nAnalyze and execute the next command or provide the final answer."})
                    continue
                else:
                    print(f"{COLOR_AI}Mastermind:{COLOR_RESET}\n{response}")
                    messages.append({"role": "assistant", "content": response})
                    break
    except KeyboardInterrupt:
        print(f"\n{COLOR_SYS}[!] Shutdown initiated...{COLOR_RESET}")
    finally:
        print(f"{COLOR_SYS}[+] Session terminated.{COLOR_RESET}")

if __name__ == "__main__":
    main()
