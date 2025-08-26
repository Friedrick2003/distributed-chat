import React, { useEffect, useMemo, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

type FileMeta = { url: string; name: string; size: number; contentType: string };
type ChatMessage = {
  id?: string;
  roomId: string;
  sender: string;
  type: "text" | "file";
  content?: string;
  file?: FileMeta;
  timestamp: number;
};

const CHAT_URL = "http://localhost:4000";
const FILE_URL = "http://localhost:5000";

export default function App() {
  const [username, setUsername] = useState(`user-${Math.floor(Math.random() * 10000)}`);
  const [room, setRoom] = useState("general");
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const socket = useMemo(() => {
    const s = io(CHAT_URL, { auth: { username } });
    socketRef.current = s;
    return s;
  }, [username]);

  useEffect(() => {
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("message", (m: ChatMessage) => setMessages((prev) => [...prev, m]));
    socket.on("system", (msg: string) => {
      setMessages((prev) => [...prev, { id: String(Date.now()), roomId: room, sender: "system", type: "text", content: msg, timestamp: Date.now() }]);
    });
    socket.on("typing", ({ user, isTyping }: { user: string; isTyping: boolean }) => {
      setTypingUsers((prev) => {
        const set = new Set(prev);
        if (isTyping) set.add(user); else set.delete(user);
        return Array.from(set);
      });
    });
    return () => { socket.disconnect(); };
  }, [socket]);

  useEffect(() => {
    socket.emit("join", room, () => {});
    return () => { socket.emit("leave", room, () => {}); };
  }, [room, socket]);

  const sendText = () => {
    if (!text.trim()) return;
    const payload: Partial<ChatMessage> = { roomId: room, type: "text", content: text.trim() };
    socket.emit("message", payload, (ack: ChatMessage) => setMessages((m) => [...m, ack]));
    setText("");
    socket.emit("typing", room, false);
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${FILE_URL}/upload`, { method: "POST", body: form });
    const data = (await res.json()) as FileMeta;
    const payload: Partial<ChatMessage> = { roomId: room, type: "file", file: data };
    socket.emit("message", payload, (ack: ChatMessage) => setMessages((m) => [...m, ack]));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", margin: 20 }}>
      <h2>Distributed Chat</h2>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <label>
          Username:
          <input value={username} onChange={(e) => setUsername(e.target.value)} style={{ marginLeft: 6 }} />
        </label>
        <label>
          Room:
          <input value={room} onChange={(e) => setRoom(e.target.value)} style={{ marginLeft: 6 }} />
        </label>
        <span style={{ color: connected ? "green" : "red" }}>{connected ? "connected" : "disconnected"}</span>
      </div>

      <div style={{ marginTop: 16, border: "1px solid #ddd", height: 400, overflow: "auto", padding: 10 }}>
        {messages.map((m) => (
          <div key={m.id} style={{ marginBottom: 8 }}>
            <strong>{m.sender}</strong>:{" "}
            {m.type === "text" && m.content}
            {m.type === "file" && m.file && (
              <span>
                <a href={m.file.url} target="_blank" rel="noreferrer">{m.file.name}</a>{" "}
                <small>({Math.round(m.file.size / 1024)} KB)</small>
              </span>
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 10 }}>
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            socket.emit("typing", room, e.target.value.length > 0);
          }}
          onKeyDown={(e) => { if (e.key === "Enter") sendText(); }}
          placeholder="Type a message"
          style={{ width: "60%" }}
        />
        <button onClick={sendText} style={{ marginLeft: 6 }}>Send</button>
        <input type="file" ref={fileInputRef} onChange={onFileChange} style={{ marginLeft: 10 }} />
      </div>

      {typingUsers.length > 0 && (
        <div style={{ marginTop: 8, fontStyle: "italic", color: "#777" }}>
          {typingUsers.join(", ")} typing...
        </div>
      )}
    </div>
  );
}