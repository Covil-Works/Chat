import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:3000";

let socketClient = null;

export function getSocketClient() {
  if (!socketClient) {
    socketClient = io(SOCKET_URL, {
      autoConnect: false,
      transports: ["websocket", "polling"]
    });
  }

  return socketClient;
}

export function closeSocketClient() {
  if (socketClient) {
    socketClient.disconnect();
    socketClient.removeAllListeners();
    socketClient = null;
  }
}
