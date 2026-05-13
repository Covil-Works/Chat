function OnlineUsers({ users }) {
  return (
    <aside className="online-users">
      <h3>Online</h3>
      {users.length === 0 ? <p className="muted">Sem usuarios conectados.</p> : null}
      <ul>
        {users.map((user) => (
          <li key={user.sessionId}>{user.displayName}</li>
        ))}
      </ul>
    </aside>
  );
}

export default OnlineUsers;
