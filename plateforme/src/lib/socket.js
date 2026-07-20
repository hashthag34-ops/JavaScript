// pages/api/socket.js
import { Server } from "socket.io";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default function SocketHandler(req, res) {
  if (res.socket.server.io) {
    console.log("Le serveur socket tourne déjà");
    res.end();
    return;
  }

  console.log("Initialisation du serveur Socket.io...");
  const io = new Server(res.socket.server, {
    path: "/api/socket",
    addTrailingSlash: false,
  });
  res.socket.server.io = io;

  io.on("connection", (socket) => {
    console.log("Client connecté :", socket.id);

    // Un utilisateur rejoint un groupe (section) spécifique
    socket.on("join-room", (roomName) => {
      socket.join(roomName);
      console.log(`Socket ${socket.id} a rejoint la room : ${roomName}`);
    });

    // Quand un utilisateur envoie un message
    socket.on("send-message", (data) => {
      // Diffuse le message uniquement aux membres du groupe (room) concerné
      socket.to(data.groupe).emit("receive-message", data);
    });

    // Quand un message est modifié
    socket.on("edit-message", (data) => {
      socket.to(data.groupe).emit("message-edited", data);
    });

    // Quand un message est supprimé
    socket.on("delete-message", (data) => {
      socket.to(data.groupe).emit("message-deleted", data);
    });

    socket.on("disconnect", () => {
      console.log("Client déconnecté :", socket.id);
    });
  });

  res.end();
}