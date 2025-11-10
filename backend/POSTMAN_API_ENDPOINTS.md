# API Endpoints for Postman Testing

## Base URL
```
http://localhost:3000
```

## Authentication Endpoints (No Token Required)

### 1. Signup
- **Method:** `POST`
- **URL:** `http://localhost:3000/auth/signup`
- **Headers:** `Content-Type: application/json`
- **Body (JSON):**
```json
{
  "displayName": "John Doe",
  "email": "john@example.com",
  "username": "johndoe",
  "password": "password123"
}
```

### 2. Login
- **Method:** `POST`
- **URL:** `http://localhost:3000/auth/login`
- **Headers:** `Content-Type: application/json`
- **Body (JSON):**
```json
{
  "username": "johndoe",
  "password": "password123"
}
```
**Note:** You can use email instead of username.

**Response:** Returns a token that you need to use for room endpoints.

---

## Room Endpoints (Token Required)

**Important:** Add this header to all room endpoints:
- **Header Key:** `Authorization`
- **Header Value:** `Bearer <your_token_here>`

### 3. Create Room
- **Method:** `POST`
- **URL:** `http://localhost:3000/room/`
- **Headers:** 
  - `Content-Type: application/json`
  - `Authorization: Bearer <token>`
- **Body (JSON, optional):**
```json
{
  "maxPlayers": 4,
  "gameDuration": 15
}
```

### 4. Get All Rooms
- **Method:** `GET`
- **URL:** `http://localhost:3000/room/`
- **Headers:** `Authorization: Bearer <token>`

### 5. Get Room by Code
- **Method:** `GET`
- **URL:** `http://localhost:3000/room/:roomCode`
- **Example:** `http://localhost:3000/room/ABC123`
- **Headers:** `Authorization: Bearer <token>`

### 6. Join Room
- **Method:** `POST`
- **URL:** `http://localhost:3000/room/:roomCode/join`
- **Example:** `http://localhost:3000/room/ABC123/join`
- **Headers:** `Authorization: Bearer <token>`

### 7. Leave Room
- **Method:** `POST`
- **URL:** `http://localhost:3000/room/:roomCode/leave`
- **Headers:** `Authorization: Bearer <token>`

### 8. Update Ready Status
- **Method:** `PUT`
- **URL:** `http://localhost:3000/room/:roomCode/ready`
- **Headers:** 
  - `Content-Type: application/json`
  - `Authorization: Bearer <token>`
- **Body (JSON):**
```json
{
  "isReady": true
}
```

### 9. Update Score
- **Method:** `PUT`
- **URL:** `http://localhost:3000/room/:roomCode/score`
- **Headers:** 
  - `Content-Type: application/json`
  - `Authorization: Bearer <token>`
- **Body (JSON):**
```json
{
  "score": 100
}
```

### 10. Start Game
- **Method:** `POST`
- **URL:** `http://localhost:3000/room/:roomCode/start`
- **Headers:** `Authorization: Bearer <token>`
- **Note:** Only the host can start the game.

### 11. Finish Game
- **Method:** `POST`
- **URL:** `http://localhost:3000/room/:roomCode/finish`
- **Headers:** `Authorization: Bearer <token>`

---

## Testing Steps in Postman

1. **First, start your backend server:**
   ```bash
   cd backend
   npm run dev
   ```

2. **Test Signup:**
   - Create a POST request to `http://localhost:3000/auth/signup`
   - Add the signup JSON body
   - Copy the `token` from the response

3. **Test Login (if you already have an account):**
   - Create a POST request to `http://localhost:3000/auth/login`
   - Add the login JSON body
   - Copy the `token` from the response

4. **Test Room Endpoints:**
   - Use the token from step 2 or 3
   - Add `Authorization: Bearer <token>` header to all room requests
   - Test creating a room, then use the `roomCode` from the response for other endpoints

---

## Quick Reference

| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/auth/signup` | POST | No | Create a new user account |
| `/auth/login` | POST | No | Login and get token |
| `/room/` | POST | Yes | Create a new room |
| `/room/` | GET | Yes | Get all waiting rooms |
| `/room/:roomCode` | GET | Yes | Get room details by code |
| `/room/:roomCode/join` | POST | Yes | Join a room |
| `/room/:roomCode/leave` | POST | Yes | Leave a room |
| `/room/:roomCode/ready` | PUT | Yes | Update ready status |
| `/room/:roomCode/score` | PUT | Yes | Update player score |
| `/room/:roomCode/start` | POST | Yes | Start the game (host only) |
| `/room/:roomCode/finish` | POST | Yes | Finish the game |

