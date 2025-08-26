export type FileMeta = {
  url: string;
  name: string;
  size: number;
  contentType: string;
};

export type ChatMessage = {
  id?: string;
  roomId: string;
  sender: string;
  type: "text" | "file";
  content?: string;
  file?: FileMeta;
  timestamp: number;
};