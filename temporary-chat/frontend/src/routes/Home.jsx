import { useState } from "react";
import { useNavigate } from "react-router-dom";
import CreateRoomForm from "../components/CreateRoomForm";
import { createRoom } from "../services/api";

function Home() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCreateRoom = async (payload) => {
    try {
      setLoading(true);
      setError("");
      const room = await createRoom(payload);
      navigate(room.url);
    } catch (requestError) {
      setError(requestError.message || "Nao foi possivel criar a sala.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-center">
      <CreateRoomForm onSubmit={handleCreateRoom} loading={loading} error={error} />
    </main>
  );
}

export default Home;
