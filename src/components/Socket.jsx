import { io } from "socket.io-client";

const backendUrl = (import.meta.env.VITE_BACKEND || "").trim().replace(/\/$/, "");

const socket = io(backendUrl, {
  withCredentials: true,
  transports: ["polling", "websocket"],
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 15000,
});

export default socket;
