const jwt = require('jsonwebtoken');
const User = require('../models/User');

// In-memory demo fallback store
const memoryUsers = new Map();
const JWT_SECRET = process.env.JWT_SECRET || 'antigravity_secret_phrase_xyz_123';

const createToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '7d' });
};

exports.signup = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    // Try Mongoose
    const isMongooseReady = User.db.readyState === 1;
    if (isMongooseReady) {
      let user = await User.findOne({ email });
      if (user) {
        return res.status(400).json({ message: 'User already exists' });
      }
      user = new User({ email, password });
      await user.save();

      const token = createToken(user._id);
      return res.status(201).json({
        token,
        user: {
          id: user._id,
          email: user.email,
          fullName: user.fullName,
          bio: user.bio
        }
      });
    } else {
      // Fallback
      if (memoryUsers.has(email)) {
        return res.status(400).json({ message: 'User already exists (Demo Mode)' });
      }
      const mockId = 'demo_' + Math.random().toString(36).substr(2, 9);
      const mockUser = {
        _id: mockId,
        email,
        password, // stored plain for mock comparison
        fullName: 'Alexander Sterling',
        bio: 'Head of AI Research at Sterling Tech Lab.'
      };
      memoryUsers.set(email, mockUser);

      const token = createToken(mockId);
      return res.status(201).json({
        token,
        user: {
          id: mockId,
          email: mockUser.email,
          fullName: mockUser.fullName,
          bio: mockUser.bio
        },
        demoMode: true
      });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const isMongooseReady = User.db.readyState === 1;
    if (isMongooseReady) {
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }

      const token = createToken(user._id);
      return res.json({
        token,
        user: {
          id: user._id,
          email: user.email,
          fullName: user.fullName,
          bio: user.bio
        }
      });
    } else {
      // Demo Fallback
      const user = memoryUsers.get(email);
      if (!user || user.password !== password) {
        return res.status(400).json({ message: 'Invalid credentials (Demo Mode)' });
      }

      const token = createToken(user._id);
      return res.json({
        token,
        user: {
          id: user._id,
          email: user.email,
          fullName: user.fullName,
          bio: user.bio
        },
        demoMode: true
      });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const isMongooseReady = User.db.readyState === 1;
    if (isMongooseReady && !req.user.id.startsWith('demo_')) {
      const user = await User.findById(req.user.id).select('-password');
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json({ user });
    } else {
      // Find in memory
      let matchedUser = null;
      for (const u of memoryUsers.values()) {
        if (u._id === req.user.id) {
          matchedUser = u;
          break;
        }
      }
      if (!matchedUser) {
        // Fallback dummy
        matchedUser = {
          _id: req.user.id,
          email: 'alex@aura.ai',
          fullName: 'Alexander Sterling',
          bio: 'Head of AI Research at Sterling Tech Lab.'
        };
      }
      return res.json({
        user: {
          id: matchedUser._id,
          email: matchedUser.email,
          fullName: matchedUser.fullName,
          bio: matchedUser.bio
        },
        demoMode: true
      });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  const { fullName, bio } = req.body;
  try {
    const isMongooseReady = User.db.readyState === 1;
    if (isMongooseReady && !req.user.id.startsWith('demo_')) {
      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      
      if (fullName) user.fullName = fullName;
      if (bio) user.bio = bio;
      await user.save();

      return res.json({
        message: 'Profile updated successfully',
        user: {
          id: user._id,
          email: user.email,
          fullName: user.fullName,
          bio: user.bio
        }
      });
    } else {
      // Update memory
      let matchedUser = null;
      for (const [email, u] of memoryUsers.entries()) {
        if (u._id === req.user.id) {
          if (fullName) u.fullName = fullName;
          if (bio) u.bio = bio;
          memoryUsers.set(email, u);
          matchedUser = u;
          break;
        }
      }
      if (!matchedUser) {
        matchedUser = {
          _id: req.user.id,
          email: 'alex@aura.ai',
          fullName: fullName || 'Alexander Sterling',
          bio: bio || 'Head of AI Research at Sterling Tech Lab.'
        };
      }
      return res.json({
        message: 'Profile updated successfully (Demo Mode)',
        user: {
          id: matchedUser._id,
          email: matchedUser.email,
          fullName: matchedUser.fullName,
          bio: matchedUser.bio
        },
        demoMode: true
      });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
