import type { MessagingAdapter, SendMessageInput, SendMessageResult } from "./types.js";

export class MockMessagingAdapter implements MessagingAdapter {
  async send(input: SendMessageInput): Promise<SendMessageResult> {
    return {
      ok: true,
      providerMessageId: `mock_${input.channel}_${Date.now()}`,
    };
  }
}
