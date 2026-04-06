import { config } from "../../config.js";
import { MockMessagingAdapter } from "./mock.js";
import { TwilioMessagingAdapter } from "./twilio.js";
import type { MessagingAdapter } from "./types.js";

export function createMessagingAdapter(): MessagingAdapter {
  switch (config.messagingProvider) {
    case "twilio":
      return new TwilioMessagingAdapter();
    case "meta_whatsapp":
      // Placeholder: Meta Cloud API uses different auth; extend when keys available.
      return new MockMessagingAdapter();
    default:
      return new MockMessagingAdapter();
  }
}
