import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./routes/Home";
import Room from "./routes/Room";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/:slug" element={<Room />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
