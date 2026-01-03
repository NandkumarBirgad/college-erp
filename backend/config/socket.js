const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

const initializeSocket = (server) => {
  const io = socketIO(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      credentials: true
    },
    pingTimeout: 60000,
  });

  // Authentication middleware for Socket.IO
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');

      if (!user || !user.isActive) {
        return next(new Error('User not found or inactive'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`✅ User connected: ${socket.user.name} (${socket.user.role})`);

    // Join user-specific room
    socket.join(`${socket.user.role}-${socket.user._id}`);
    socket.join(`role-${socket.user.role}`);
    
    if (socket.user.department) {
      socket.join(`department-${socket.user.department}`);
    }
    
    if (socket.user.year) {
      socket.join(`year-${socket.user.year}`);
    }

    // Handle custom events
    socket.on('join-room', (room) => {
      socket.join(room);
      console.log(`User ${socket.user.name} joined room: ${room}`);
    });

    socket.on('leave-room', (room) => {
      socket.leave(room);
      console.log(`User ${socket.user.name} left room: ${room}`);
    });

    // Typing indicator for chat
    socket.on('typing', (data) => {
      socket.broadcast.to(data.room).emit('user-typing', {
        user: socket.user.name,
        room: data.room
      });
    });

    socket.on('stop-typing', (data) => {
      socket.broadcast.to(data.room).emit('user-stop-typing', {
        user: socket.user.name,
        room: data.room
      });
    });

    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.user.name}`);
    });

    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  return io;
};

module.exports = initializeSocket;