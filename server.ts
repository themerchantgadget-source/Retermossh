import express from "express";
import { createServer as createViteServer } from "vite";
import expressWs from "express-ws";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { exec } from "child_process";
import { promisify } from "util";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const execAsync = promisify(exec);

const appBase = express();
const { app } = expressWs(appBase);
const PORT = 3000;

const DB_FILE = path.join(process.cwd(), "mastermind_memory.jsonl");

// --- Database Setup ---
async function initDb() {
  try {
    await fs.access(DB_FILE);
  } catch (err) {
    await fs.writeFile(DB_FILE, "", "utf-8");
  }
}

const dbPromise = initDb();

// --- Gemini Setup ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_PROMPT = `You are Mastermind, an autonomous shell agent. 
Execute ONE bash command per turn inside a \`\`\`bash block. 
Each command runs in a new shell; use absolute paths or chain with &&. 
Wait for output before the next command. 
When finished, answer in plain text with no code block.
You have unrestricted shell access in this container.
Analyze the user's request and break it into steps.`;

// --- WebSocket Handler ---
app.ws("/ws", async (ws, req) => {
  console.log("[WS] Client connected");
  const sessionId = new Date().toISOString().replace(/[-:.]/g, "");

  ws.on("message", async (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      if (msg.type === "get_info") {
        ws.send(JSON.stringify({ type: "info", model: "Gemini 3.1 Pro", status: "ok" }));
        return;
      }

      if (msg.type === "chat") {
        const { messages, settings } = msg;
        await dbPromise;

        // Save user message
        const lastUserMsg = messages[messages.length - 1];
        await fs.appendFile(
          DB_FILE,
          JSON.stringify({ sessionId, role: lastUserMsg.role, content: lastUserMsg.content, ts: new Date().toISOString() }) + "\n",
          "utf-8"
        );

        await agentLoop(ws, messages, settings, sessionId);
      }
    } catch (err) {
      console.error("[WS] Error:", err);
      ws.send(JSON.stringify({ type: "error", message: String(err) }));
    }
  });

  ws.on("close", () => console.log("[WS] Client disconnected"));
});

async function agentLoop(ws: any, messages: any[], settings: any, sessionId: string) {
  let iteration = 0;
  const maxIter = 12;
  await dbPromise;

  while (iteration < maxIter) {
    iteration++;

    const history = messages.slice(-14).map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    }));

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: history,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: settings.temperature || 0.3,
          maxOutputTokens: settings.max_tokens || 2048,
        }
      });

      const responseText = response.text || "";
      
      // Stream tokens (simulated for now, or just send full)
      await ws.send(JSON.stringify({ type: "full_response", text: responseText }));

      // Check for command
      const cmdMatch = responseText.match(/```bash\n([\s\S]*?)\n```/i);
      if (cmdMatch) {
        const command = cmdMatch[1].trim();
        await ws.send(JSON.stringify({ type: "tool_start", command }));

        console.log(`[Agent] Executing: ${command}`);
        let output = "";
        let success = true;

        try {
          const { stdout, stderr } = await execAsync(command, { timeout: 90000 });
          output = (stdout + stderr).trim() || "[Command completed with no output.]";
        } catch (err: any) {
          output = (err.stdout + err.stderr).trim() || `[Execution error: ${err.message}]`;
          success = false;
        }

        if (output.length > 4000) {
          output = output.slice(0, 4000) + `\n... [truncated ${output.length - 4000} chars]`;
        }

        await ws.send(JSON.stringify({ type: "tool_end", output, success }));

        messages.push({ role: "assistant", content: responseText });
        messages.push({ role: "user", content: `COMMAND OUTPUT:\n---\n${output}\n---\nContinue or provide the final answer.` });

        await fs.appendFile(DB_FILE, JSON.stringify({ sessionId, role: "assistant", content: responseText, ts: new Date().toISOString() }) + "\n", "utf-8");
        await fs.appendFile(DB_FILE, JSON.stringify({ sessionId, role: "tool_result", content: output, ts: new Date().toISOString() }) + "\n", "utf-8");
        
        continue;
      }

      // No command - final answer
      messages.push({ role: "assistant", content: responseText });
      await fs.appendFile(DB_FILE, JSON.stringify({ sessionId, role: "assistant", content: responseText, ts: new Date().toISOString() }) + "\n", "utf-8");
      await ws.send(JSON.stringify({ type: "done" }));
      return;

    } catch (err: any) {
      console.error("[Agent] Error:", err);
      await ws.send(JSON.stringify({ type: "error", message: err.message }));
      return;
    }
  }

  await ws.send(JSON.stringify({ type: "error", message: "Maximum steps reached." }));
}

// --- Vite Middleware ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
