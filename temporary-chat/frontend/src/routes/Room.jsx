import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ChatWindow from "../components/ChatWindow";
import JoinRoomForm from "../components/JoinRoomForm";
import RoomNotFound from "./RoomNotFound";
import { getRoomMessages, getRoomStatus, joinRoom } from "../services/api";
import { getSocketClient } from "../services/socket";

function Room() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [loadingStatus, setLoadingStatus] = useState(true);
  const [roomStatus, setRoomStatus] = useState(null);
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [chatError, setChatError] = useState("");
  const [roomExpired, setRoomExpired] = useState(false);

  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);

  const storageKey = useMemo(() => `temporary-chat:session:${slug}`, [slug]);

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      try {
        setLoadingStatus(true);
        const status = await getRoomStatus(slug);
        if (!active) {
          return;
        }

        if (!status.exists) {
          setRoomStatus({ exists: false });
          return;
        }

        setRoomStatus(status);

        const stored = sessionStorage.getItem(storageKey);
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (parsed?.sessionId && parsed?.roomSlug === slug) {
              setSession(parsed);
            }
          } catch (_) {
            sessionStorage.removeItem(storageKey);
          }
        }
      } catch (error) {
        if (active) {
          setJoinError(error.message || "Nao foi possivel carregar a sala.");
        }
      } finally {
        if (active) {
          setLoadingStatus(false);
        }
      }
    }

    loadStatus();
    return () => {
      active = false;
    };
  }, [slug, storageKey]);

  useEffect(() => {
    if (!session?.sessionId || !roomStatus?.exists) {
      return undefined;
    }

    const socket = getSocketClient();
    setChatError("");

    const onRoomJoined = async (payload) => {
      setMessages(payload.messages || []);
      setOnlineUsers(payload.onlineUsers || []);

      const completedSession = {
        sessionId: session.sessionId,
        roomSlug: slug,
        displayName: payload.displayName || session.displayName || "Anonimo"
      };
      setSession(completedSession);
      sessionStorage.setItem(storageKey, JSON.stringify(completedSession));

      try {
        const recent = await getRoomMessages(slug, session.sessionId);
        setMessages(recent.messages || []);
      } catch (_) {
        // ignore: socket already provides history
      }
    };

    const onNewMessage = (message) => {
      setMessages((current) => [...current, message]);
    };

    const onOnlineUsersUpdated = ({ onlineUsers: users }) => {
      setOnlineUsers(users || []);
    };

    const onRoomExpired = () => {
      setRoomExpired(true);
      sessionStorage.removeItem(storageKey);
      setSession(null);
      setMessages([]);
      setOnlineUsers([]);
    };

    const onSocketError = (payload) => {
      const message = payload?.message || "Erro em tempo real.";
      if (payload?.code === "INVALID_SESSION" || payload?.code === "INVALID_SESSION_ROOM") {
        sessionStorage.removeItem(storageKey);
        setSession(null);
        setJoinError("Sua sessao expirou. Entre novamente.");
        return;
      }
      setChatError(message);
    };

    socket.on("room_joined", onRoomJoined);
    socket.on("new_message", onNewMessage);
    socket.on("online_users_updated", onOnlineUsersUpdated);
    socket.on("room_expired", onRoomExpired);
    socket.on("error", onSocketError);

    if (!socket.connected) {
      socket.connect();
    }

    socket.emit(
      "join_room",
      {
        roomSlug: slug,
        sessionId: session.sessionId
      },
      (response) => {
        if (response?.ok === false) {
          onSocketError(response.error || {});
        }
      }
    );

    return () => {
      socket.emit("leave_room", {
        roomSlug: slug,
        sessionId: session.sessionId
      });
      socket.off("room_joined", onRoomJoined);
      socket.off("new_message", onNewMessage);
      socket.off("online_users_updated", onOnlineUsersUpdated);
      socket.off("room_expired", onRoomExpired);
      socket.off("error", onSocketError);
      socket.disconnect();
    };
  }, [roomStatus?.exists, session?.sessionId, session?.displayName, slug, storageKey]);

  const handleJoinRoom = async ({ displayName, password }) => {
    try {
      setJoinLoading(true);
      setJoinError("");

      const joined = await joinRoom(slug, {
        displayName,
        password
      });

      const sessionPayload = {
        sessionId: joined.sessionId,
        roomSlug: joined.roomSlug,
        displayName: joined.displayName
      };

      sessionStorage.setItem(storageKey, JSON.stringify(sessionPayload));
      setSession(sessionPayload);
    } catch (error) {
      setJoinError(error.message || "Nao foi possivel entrar na sala.");
    } finally {
      setJoinLoading(false);
    }
  };

  const handleSendMessage = (content) => {
    if (!session?.sessionId) {
      return;
    }
    const socket = getSocketClient();
    socket.emit(
      "send_message",
      {
        roomSlug: slug,
        sessionId: session.sessionId,
        content
      },
      (response) => {
        if (response?.ok === false) {
          setChatError(response.error?.message || "Nao foi possivel enviar a mensagem.");
        }
      }
    );
  };

  if (loadingStatus) {
    return (
      <main className="page-center">
        <div className="card form">
          <p>Carregando sala...</p>
        </div>
      </main>
    );
  }

  if (!roomStatus?.exists) {
    return <RoomNotFound />;
  }

  if (roomExpired) {
    return (
      <main className="page-center">
        <div className="card form">
          <p>Essa sala expirou por inatividade.</p>
          <button type="button" onClick={() => navigate("/")}>
            Criar uma nova sala
          </button>
        </div>
      </main>
    );
  }

  if (!session?.sessionId) {
    return (
      <main className="page-center">
        <JoinRoomForm
          requiresPassword={roomStatus.requiresPassword}
          loading={joinLoading}
          error={joinError}
          onSubmit={handleJoinRoom}
        />
      </main>
    );
  }

  return (
    <main className="page-chat">
      <ChatWindow
        roomSlug={slug}
        currentSessionId={session.sessionId}
        messages={messages}
        onlineUsers={onlineUsers}
        error={chatError}
        onSendMessage={handleSendMessage}
      />
    </main>
  );
}

export default Room;
