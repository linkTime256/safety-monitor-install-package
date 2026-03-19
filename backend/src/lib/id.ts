import crypto from "node:crypto";

export function stableId(parts: Array<string | undefined | null>) {
  const input = parts.filter(Boolean).join("|");
  return crypto.createHash("sha256").update(input).digest("hex").slice(0, 24);
}

