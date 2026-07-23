import { Server } from "socket.io";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default function SocketHandler(req, res) {
  // On vérifie si l'instance globale ou serveur existe déjà
  if (res.socket.server.io || global.io) {
    // S'assurer que global.io est bien assigné
    if (!global.io && res.socket.server.io) {
      global.io = res.socket.server.io;
    }
    res.end();
    return;
  }

  console.log("Initialisation du serveur Socket.io...");

  const io = new Server(res.socket.server, {
    path: "/api/socket", // Ajout du slash initial pour correspondre au client
    addTrailingSlash: false,
  });

  // Stockage sur l'instance serveur ET sur l'objet global Node.js
  res.socket.server.io = io;
  global.io = io;

  io.on("connection", (socket) => {
    console.log("Client connecté :", socket.id);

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

    socket.on("leave-room", (roomName) => {
      socket.leave(roomName);
      console.log(`Socket ${socket.id} a quitté la room : ${roomName}`);
    });
  });

  res.end();
}