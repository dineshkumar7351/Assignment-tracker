# # Track App - Complete Authentication System

A full-stack React Native application with role-based authentication using Expo Router, Node.js backend, and JWT authentication.

## Features

### Frontend (React Native with Expo)
- ✅ LoginScreen and SignupScreen with email, password, and role selection (student/teacher)
- ✅ JWT token + role storage in AsyncStorage
- ✅ Role-based navigation:
  - StudentDashboard → "Welcome Student" with user info and quick actions
  - TeacherDashboard → "Welcome Teacher" with user info and quick actions
- ✅ Logout functionality that clears AsyncStorage and redirects to LoginScreen
- ✅ Auto-redirect on app startup based on stored token + role
- ✅ Clean UI with modern styling
- ✅ Expo Router for navigation

### Backend (Node.js + Express)
- ✅ Express server with CORS support
- ✅ User model with email, password (hashed with bcrypt), and role
- ✅ Authentication routes:
  - `POST /api/auth/signup` → register new user
  - `POST /api/auth/login` → login and return JWT token + role
  - `GET /api/auth/me` → return user info (protected route)
- ✅ JWT authentication with jsonwebtoken
- ✅ Middleware to protect routes and extract user from token
- ✅ Secure password hashing with bcrypt
- ✅ In-memory storage (for demonstration - easily replaceable with MongoDB)

## Project Structure

```
track/
├── app/                          # Expo Router app directory
│   ├── _layout.jsx              # Root layout with AuthProvider
│   ├── index.jsx                # Main entry point with auth logic
│   ├── signup.jsx               # Signup route
│   ├── student-dashboard.jsx    # Student dashboard route
│   └── teacher-dashboard.jsx    # Teacher dashboard route
├── backend/                     # Node.js backend
│   ├── middleware/
│   │   └── auth.js             # JWT authentication middleware
│   ├── models/
│   │   └── User.js             # User model (in-memory)
│   ├── routes/
│   │   └── auth.js             # Authentication routes
│   ├── .env                    # Environment variables
│   ├── package.json            # Backend dependencies
│   └── server.js               # Express server
├── context/
│   └── AuthContext.js          # React Context for authentication
├── screens/                    # React Native screens
│   ├── LoginScreen.js          # Login screen component
│   ├── SignupScreen.js         # Signup screen component
│   ├── StudentDashboard.js     # Student dashboard component
│   └── TeacherDashboard.js     # Teacher dashboard component
├── App.js                      # Expo Router configuration
└── package.json               # Frontend dependencies
```

## Setup Instructions

### 1. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Start the server
npm start
```

The backend server will run on `http://localhost:3000`

### 2. Frontend Setup
```bash
# Navigate to main directory
cd ..

# Install dependencies (if not already done)
npm install

# Start Expo development server
npm start
```

### 3. Environment Configuration

The backend uses these environment variables (already configured in `.env`):
- `JWT_SECRET`: Secret key for JWT tokens
- `PORT`: Server port (default: 3000)

## API Endpoints

### POST /api/auth/signup
Register a new user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "role": "student" // or "teacher"
}
```

**Response:**
```json
{
  "message": "User created successfully",
  "token": "jwt_token_here",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "student"
  }
}
```

### POST /api/auth/login
Login with existing credentials.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "token": "jwt_token_here",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "student"
  }
}
```

### GET /api/auth/me
Get current user information (requires authentication).

**Headers:**
```
Authorization: Bearer jwt_token_here
```

**Response:**
```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "student"
  }
}
```

## Testing the App

1. **Start the backend server** (should show "Server running on port 3000")
2. **Start the Expo app** (`npm start`)
3. **Test the authentication flow:**
   - Open the app (should show Login screen)
   - Click "Sign Up" to create a new account
   - Choose role (Student or Teacher)
   - Fill in email and password
   - Submit to create account
   - Should automatically redirect to appropriate dashboard
   - Test logout functionality
   - Test login with existing credentials

## Authentication Flow

1. **App Launch:**
   - Check AsyncStorage for existing token + user data
   - If found, auto-redirect to appropriate dashboard
   - If not found, show Login screen

2. **Login/Signup:**
   - Send credentials to backend
   - Backend validates and returns JWT token + user info
   - Store token and user data in AsyncStorage
   - Update auth context state
   - Redirect to appropriate dashboard based on role

3. **Logout:**
   - Clear AsyncStorage
   - Clear auth context state
   - Redirect to Login screen

## Technologies Used

- **Frontend:** React Native, Expo Router, AsyncStorage, Axios
- **Backend:** Node.js, Express, JWT, bcrypt, CORS
- **Storage:** In-memory (easily replaceable with MongoDB)
- **Authentication:** JWT tokens with role-based access

## Next Steps

To make this production-ready:

1. **Replace in-memory storage with MongoDB:**
   - Install mongoose: `npm install mongoose`
   - Update User.js to use Mongoose schema
   - Connect to MongoDB in server.js

2. **Add input validation:**
   - Email format validation
   - Password strength requirements
   - Sanitize inputs

3. **Add error handling:**
   - Network error handling
   - Token expiration handling
   - Refresh token implementation

4. **Add security features:**
   - Rate limiting
   - HTTPS in production
   - Environment-specific configuration

5. **Add more features:**
   - Password reset functionality
   - Email verification
   - Profile management
   - Course/assignment management
