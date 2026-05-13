import { useState } from "react";

function CreateRoomForm({ onSubmit, loading, error }) {
  const [roomName, setRoomName] = useState("");
  const [password, setPassword] = useState("");
  const [maxUsers, setMaxUsers] = useState(10);

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit({
      slug: roomName,
      password: password.trim() || undefined,
      maxUsers: Number(maxUsers)
    });
  };

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h1>Temporary Chat</h1>
      <p className="muted">Crie uma sala temporaria e compartilhe a URL.</p>

      <label htmlFor="roomName">Nome da sala</label>
      <input
        id="roomName"
        type="text"
        value={roomName}
        onChange={(event) => setRoomName(event.target.value)}
        placeholder="Ilha da Galera"
        required
      />

      <label htmlFor="password">Senha opcional</label>
      <input
        id="password"
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Digite a senha da sala"
      />

      <label htmlFor="maxUsers">Limite de usuarios (max 10)</label>
      <input
        id="maxUsers"
        type="number"
        min="1"
        max="10"
        value={maxUsers}
        onChange={(event) => setMaxUsers(event.target.value)}
      />

      {error ? <p className="error">{error}</p> : null}

      <button type="submit" disabled={loading}>
        {loading ? "Criando..." : "Criar sala"}
      </button>
    </form>
  );
}

export default CreateRoomForm;
