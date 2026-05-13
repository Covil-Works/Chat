import { useNavigate } from "react-router-dom";

function RoomNotFound() {
  const navigate = useNavigate();

  return (
    <main className="page-center">
      <div className="card form">
        <p>Essa sala nao existe ou nao ha nenhuma sala ativa com esse nome.</p>
        <button type="button" onClick={() => navigate("/")}>
          Criar uma nova sala
        </button>
      </div>
    </main>
  );
}

export default RoomNotFound;
