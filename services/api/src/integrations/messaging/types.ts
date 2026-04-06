export interface SendMessageInput {
  to: string;
  body: string;
  channel: "whatsapp" | "sms";
}

export interface SendMessageResult {
  ok: boolean;
  providerMessageId?: string;
  error?: string;
}

export interface MessagingAdapter {
  send(input: SendMessageInput): Promise<SendMessageResult>;
}
