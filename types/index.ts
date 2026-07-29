export type CodexCategory = 'command' | 'tool' | 'architecture' | 'note';

export interface CodexItem {
  id: string;
  title: string;
  category: CodexCategory;
  metadata: Record<string, any>;
  content: string; // Markdown
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}
