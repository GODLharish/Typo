import mongoose from "mongoose";

const roomSchema = mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    players: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User"
        },
        username: String,
        displayName: String,
        score: {
          type: Number,
          default: 0
        },
        isReady: {
          type: Boolean,
          default: false
        }
      }
    ],
    status: {
      type: String,
      enum: ["waiting", "playing", "finished"],
      default: "waiting"
    },
    maxPlayers: {
      type: Number,
      default: 4,
      min: 2,
      max: 10
    },
    gameStarted: {
      type: Boolean,
      default: false
    },
    gameDuration: {
      type: Number,
      default: 15 // seconds
    }
  },
  {
    timestamps: true
  }
);

export const Room = mongoose.model("Room", roomSchema);

