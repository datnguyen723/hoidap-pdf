export interface PdfPage {
  pageNumber: number;
  text: string;
}

export interface UploadedFile {
  id: string; // Unique identifier: fileName + uploadDate
  file: File;
  text: string; // Full text for reference
  pages: PdfPage[];
  uploadDate: Date;
}

export interface QueryResult {
  answer: string;
  sources: string[];
  sourceFile: string | null;
  sourcePageNumber: number | null;
  uploadDate: Date | null;
}

// New types for chat history
export interface UserMessage {
  type: 'user';
  content: string;
}

export interface BotMessage {
  type: 'bot';
  content: string;
  result: QueryResult;
  isError?: boolean;
}

export type ChatMessage = UserMessage | BotMessage;