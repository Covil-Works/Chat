import { useState } from "react";

function JoinRoomForm({ requiresPassword, loading, error, onSubmit }) {
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit({
      displayName,
      password: requiresPassword ? password : undefined
    });
  };

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Entrar na sala</h2>

      <label htmlFor="displayName">Seu nome</label>
      <input
        id="displayName"
        type="text"
        value={displayName}
        onChange={(event) => setDisplayName(event.target.value)}
        placeholder="David"
        required
      />

      {requiresPassword ? (
        <>
          <label htmlFor="roomPassword">Senha da sala</label>
          <input
            id="roomPassword"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Digite a senha"
            required
          />
        </>
      ) : null}

      {error ? <p className="error">{error}</p> : null}

      <button type="submit" disabled={loading}>
        {loading ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}

export default JoinRoomForm;
