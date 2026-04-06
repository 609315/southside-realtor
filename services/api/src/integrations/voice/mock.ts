import type { CreateBindingInput, CreateBindingResult, VoiceAdapter } from "./types.js";

export class MockVoiceAdapter implements VoiceAdapter {
  async createBinding(input: CreateBindingInput): Promise<CreateBindingResult> {
    const suffix = input.customerPhone.replace(/\D/g, "").slice(-4) || "0000";
    return {
      virtualNumber: `+1555000${suffix}`,
      provider: "mock",
    };
  }
}
