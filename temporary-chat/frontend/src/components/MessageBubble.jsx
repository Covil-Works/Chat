function MessageBubble({ message, isOwn }) {
  return (
    <div className={`message-row ${isOwn ? "own" : "other"}`}>
      <div className="message-name">{message.senderName}</div>
      <div className="message-bubble">{message.content}</div>
    </div>
  );
}

export default MessageBubble;
