import { getServerEnv } from "@/env";

export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    getServerEnv();
  }
}

