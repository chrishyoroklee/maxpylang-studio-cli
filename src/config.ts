import Conf from "conf";

const config = new Conf({
  projectName: "maxpylang-studio",
  schema: {
    apiKey: { type: "string", default: "" },
    model: { type: "string", default: "claude-sonnet-4-20250514" },
    apiBase: {
      type: "string",
      default: "https://maxpylang-studio-api.onrender.com/api",
    },
  },
});

export function getApiKey(): string {
  return config.get("apiKey") as string;
}

export function setApiKey(key: string): void {
  config.set("apiKey", key);
}

export function getModel(): string {
  return config.get("model") as string;
}

export function setModel(model: string): void {
  config.set("model", model);
}

export function getApiBase(): string {
  return config.get("apiBase") as string;
}

export function getConfigPath(): string {
  return config.path;
}
