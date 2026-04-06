import { config } from "../../config.js";
import { MockVoiceAdapter } from "./mock.js";
import type { VoiceAdapter } from "./types.js";

export function createVoiceAdapter(): VoiceAdapter {
  if (config.voiceProvider === "twilio") {
    return new MockVoiceAdapter(); // Real Twilio proxy would go here
  }
  return new MockVoiceAdapter();
}
