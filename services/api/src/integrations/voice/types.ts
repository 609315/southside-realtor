export interface CreateBindingInput {
  leadId: string;
  agentId: string;
  customerPhone: string;
}

export interface CreateBindingResult {
  virtualNumber: string;
  provider: string;
}

export interface VoiceAdapter {
  createBinding(input: CreateBindingInput): Promise<CreateBindingResult>;
}
