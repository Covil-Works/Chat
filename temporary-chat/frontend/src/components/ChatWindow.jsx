import { useMemo, useState } from "react";
import MessageBubble from "./MessageBubble";
import OnlineUsers from "./OnlineUsers";

function ChatWindow({ roomSlug, currentSessionId, messages, onlineUsers, error, onSendMessage }) {
  const [text, setText] = useState("");
  const orderedMessages = useMemo(
    () => [...messages].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    [messages]
  );

  const handleSend = (event) => {
    event.preventDefault();
    if (!text.trim()) {
      return;
    }
    onSendMessage(text);
    setText("");
  };

  return (
    <div className="chat-layout">
      <section className="chat-panel">
        <header className="chat-header">
          <h2>/{roomSlug}</h2>
        </header>

        <div className="messages-list">
          {orderedMessages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isOwn={message.senderSessionId === currentSessionId}
            />
          ))}
        </div>

        <form className="message-form" onSubmit={handleSend}>
          <input
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Digite sua mensagem"
            maxLength={1000}
          />
          <button type="submit">Enviar</button>
        </form>

        {error ? <p className="error">{error}</p> : null}
      </section>

      <OnlineUsers users={onlineUsers} />
    </div>
  );
}

export default ChatWindow;
