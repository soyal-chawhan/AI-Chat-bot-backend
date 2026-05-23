const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Initialize express & database
const app = express();
connectDB();

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// Simple mock chats endpoint for settings page history or general loading
const Chat = require('./models/Chat');
const Message = require('./models/Message');
const authMiddleware = require('./middleware/auth');

app.get('/api/chats', authMiddleware, async (req, res) => {
  try {
    const isMongooseReady = Chat.db.readyState === 1;
    if (isMongooseReady && !req.user.id.startsWith('demo_')) {
      const chats = await Chat.find({ user: req.user.id }).sort({ createdAt: -1 });
      return res.json({ chats });
    } else {
      // Mock history
      return res.json({
        chats: [
          { _id: 'mock_chat_1', title: 'Quantum Computing Logic', createdAt: new Date() },
          { _id: 'mock_chat_2', title: 'Ethical AI Frameworks', createdAt: new Date(Date.now() - 3600000) },
          { _id: 'mock_chat_3', title: 'Neural Net Visualization', createdAt: new Date(Date.now() - 7200000) }
        ],
        demoMode: true
      });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Root check
app.get('/', (req, res) => {
  res.send('Aura AI Backend is running.');
});

// Setup HTTP & Socket.io server
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const JWT_SECRET = process.env.JWT_SECRET || 'antigravity_secret_phrase_xyz_123';
const aiService = require('./services/aiService');

// Socket.io JWT Authentication check
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication failed: Token is missing.'));
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.user = decoded;
    next();
  } catch (err) {
    return next(new Error('Authentication failed: Token is invalid.'));
  }
});

// Socket connection listener
io.on('connection', (socket) => {
  console.log(`User connected to Socket.io: ${socket.user.id}`);

  socket.on('user_message', async (data) => {
    const { text, model } = data;
    console.log(`Received message from ${socket.user.id}: "${text}" [Model: ${model}]`);

    try {
      // Create chat log inside DB if mongoose is active
      const isMongooseReady = Chat.db.readyState === 1;
      let activeChatId = null;
      if (isMongooseReady && !socket.user.id.startsWith('demo_')) {
        let chat = await Chat.findOne({ user: socket.user.id }).sort({ createdAt: -1 });
        if (!chat) {
          chat = new Chat({ user: socket.user.id, title: text.substring(0, 30) });
          await chat.save();
        }
        activeChatId = chat._id;

        // Save User Message
        const userMsg = new Message({
          chat: activeChatId,
          sender: 'user',
          text
        });
        await userMsg.save();
      }

      // Live stream AI response using our AI streaming service
      let accumulatedResponse = '';
      await aiService.streamAIResponse(text, model || 'Aura-4 Turbo', (chunk) => {
        accumulatedResponse += chunk.text;
        socket.emit('ai_response', chunk);
      });

      // Save AI Response
      if (isMongooseReady && activeChatId) {
        const aiMsg = new Message({
          chat: activeChatId,
          sender: 'ai',
          text: accumulatedResponse
        });
        await aiMsg.save();
      }
    } catch (err) {
      console.error('Error processing user message:', err);
      socket.emit('ai_response', {
        text: 'Error: Failed to process request on server.',
        streaming: false
      });
    }
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.user.id}`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Aura AI Backend is listening on port ${PORT}...`);
});
