import express from "express";
import { User } from "../models/userModel.js";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config.js";

const router = express.Router();

// SIGNUP
router.post("/signup", async (request, response) => {
  try {
    const { displayName, email, username, password } = request.body;

    if (!displayName || !email || !username || !password) {
      return response.status(400).send({
        message: "Please send all required fields: displayName, email, username, password."
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }, { displayName }]
    });

    if (existingUser) {
      return response.status(400).send({
        message: "User with this email, username, or displayName already exists."
      });
    }

    // Create a new User
    const newUser = await User.create({
      displayName,
      email,
      username,
      password
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId: newUser._id, username: newUser.username },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Return user data without password
    const userResponse = {
      _id: newUser._id,
      displayName: newUser.displayName,
      email: newUser.email,
      username: newUser.username,
      token
    };

    return response.status(201).send(userResponse);
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

// LOGIN
router.post("/login", async (request, response) => {
  try {
    const { username, password } = request.body;

    if (!username || !password) {
      return response.status(400).send({
        message: "Please send username and password."
      });
    }

    // Find user by username or email
    const user = await User.findOne({
      $or: [{ username }, { email: username }]
    });

    if (!user) {
      return response.status(401).send({
        message: "Invalid username or password."
      });
    }

    // Compare password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return response.status(401).send({
        message: "Invalid username or password."
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, username: user.username },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Return user data without password
    const userResponse = {
      _id: user._id,
      displayName: user.displayName,
      email: user.email,
      username: user.username,
      token
    };

    return response.status(200).send(userResponse);
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

export default router;

