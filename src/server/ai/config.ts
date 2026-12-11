export const AI_CONFIG = {
  model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
  advancedModel: process.env.GROQ_ADVANCED_MODEL || "openai/gpt-oss-120b",
  endpoint: "https://api.groq.com/openai/v1/chat/completions",
} as const;

export function reasoningOptions(model: string) {
  return model.startsWith("openai/gpt-oss-")
    ? { reasoning_effort: "low" as const }
    : {};
}
