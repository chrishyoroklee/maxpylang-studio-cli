#!/usr/bin/env node

import { program } from "commander";
import { createInterface } from "readline/promises";
import { writeFileSync } from "fs";
import {
  getApiKey,
  setApiKey,
  getModel,
  setModel,
  getApiBase,
  getConfigPath,
} from "./config.js";
import { streamGenerate } from "./generate.js";
import {
  dimText,
  streamText,
  statusMessage,
  successMessage,
  errorMessage,
  newline,
} from "./ui.js";

const MODELS = [
  "claude-sonnet-4-20250514",
  "claude-opus-4-20250514",
  "gpt-4o",
  "gpt-4o-mini",
];

program
  .name("maxpylang-studio")
  .description("Generate Max for Live plugins from text descriptions")
  .version("0.1.0");

// --- setup command ---
program
  .command("setup")
  .description("Configure your API key and model")
  .action(async () => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });

    const key = await rl.question("API key (Claude or OpenAI): ");
    if (key.trim()) {
      setApiKey(key.trim());
      successMessage("API key saved");
    }

    console.log("\nAvailable models:");
    MODELS.forEach((m, i) => console.log(`  ${i + 1}. ${m}`));
    const choice = await rl.question(`\nModel [${getModel()}]: `);
    if (choice.trim()) {
      const idx = parseInt(choice) - 1;
      if (idx >= 0 && idx < MODELS.length) {
        setModel(MODELS[idx]);
        successMessage(`Model set to ${MODELS[idx]}`);
      } else if (MODELS.includes(choice.trim())) {
        setModel(choice.trim());
        successMessage(`Model set to ${choice.trim()}`);
      }
    }

    dimText(`\nConfig saved to ${getConfigPath()}\n`);
    rl.close();
  });

// --- config command ---
program
  .command("config")
  .description("View or set configuration")
  .option("--key <key>", "Set API key")
  .option("--model <model>", "Set model")
  .action((opts) => {
    if (opts.key) {
      setApiKey(opts.key);
      successMessage("API key saved");
    }
    if (opts.model) {
      setModel(opts.model);
      successMessage(`Model set to ${opts.model}`);
    }
    if (!opts.key && !opts.model) {
      console.log(`API key: ${getApiKey() ? "***set***" : "(not set)"}`);
      console.log(`Model:   ${getModel()}`);
      console.log(`Config:  ${getConfigPath()}`);
    }
  });

// --- default command: generate ---
program
  .argument("[prompt...]", "Describe the plugin you want")
  .option("-o, --output <file>", "Output filename", "device.amxd")
  .option("-m, --model <model>", "Override model for this run")
  .action(async (promptParts: string[], opts) => {
    const prompt = promptParts.join(" ").trim();
    if (!prompt) {
      program.help();
      return;
    }

    let apiKey = getApiKey();
    if (!apiKey) {
      const rl = createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      apiKey = (await rl.question("API key (Claude or OpenAI): ")).trim();
      rl.close();
      if (!apiKey) {
        errorMessage("API key required. Run: maxpylang-studio setup");
        process.exit(1);
      }
      setApiKey(apiKey);
      successMessage("API key saved for future use");
    }

    const model = opts.model || getModel();
    const apiBase = getApiBase();
    const output = opts.output.endsWith(".amxd")
      ? opts.output
      : `${opts.output}.amxd`;

    dimText(`Model: ${model}\n`);
    dimText(`Prompt: ${prompt}\n\n`);

    let amxdB64: string | undefined;

    try {
      for await (const event of streamGenerate(prompt, apiKey, model, apiBase)) {
        switch (event.type) {
          case "chunk":
            streamText(event.content || "");
            break;
          case "status":
            statusMessage(event.content || "");
            break;
          case "code_extracted":
            newline();
            statusMessage("Running code...");
            break;
          case "success":
            amxdB64 = event.amxd_b64;
            break;
          case "error":
            errorMessage(event.content || "Generation failed");
            break;
        }
      }
    } catch (err) {
      errorMessage(err instanceof Error ? err.message : "Request failed");
      process.exit(1);
    }

    newline();

    if (amxdB64) {
      const data = Buffer.from(amxdB64, "base64");
      writeFileSync(output, data);
      successMessage(`${output} (${data.length} bytes)`);
    } else {
      errorMessage("No .amxd file generated");
      process.exit(1);
    }
  });

program.parse();
