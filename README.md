# 🚀 SupportHub – Smart Complaint & Support Ticket Management System

A MERN stack-based web application that helps users submit complaints, manage support requests, and track the progress of their tickets through a simple and user-friendly dashboard.

---

## 📌 1. Project Description

**SupportHub** is a Smart Complaint and Support Ticket Management System developed using the **MERN Stack (MongoDB, Express.js, React.js, and Node.js)**.

The main purpose of this application is to provide a centralized platform where users can create support tickets, describe their problems, track complaint statuses, and manage their support requests.

The application provides a dashboard that displays ticket statistics and allows users to manage their complaints efficiently.

---

## ✨ 2. Features and Functionality

### 👤 User Features

- User registration and login.
- Secure authentication using JSON Web Tokens (JWT).
- Password hashing using bcryptjs.
- User dashboard with ticket statistics.
- Create new complaint/support tickets.
- View all submitted tickets.
- Track ticket status.
- Search through submitted tickets.
- View and manage user profile.
- Logout functionality.

### 🎫 Ticket Management

- Create support tickets with relevant details.
- Organize complaints by category and priority.
- Track ticket progress.
- View ticket status:
  - Pending
  - In Progress
  - Resolved

### 📊 Dashboard

The dashboard provides an overview of:

- Total tickets.
- Pending tickets.
- In-progress tickets.
- Resolved tickets.
- Recent complaints.

---

## 🛠️ 3. Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend user interface |
| Vite | Frontend development and build tool |
| Node.js | Backend runtime |
| Express.js | Backend framework and REST APIs |
| MongoDB Atlas | Cloud database |
| Mongoose | MongoDB object modelling |
| JWT | User authentication |
| bcryptjs | Password hashing |
| Axios | Frontend API communication |
| CSS | Application styling |
| Git & GitHub | Version control and source code management |
| Code0 | AI-assisted development |
| Render | Backend deployment |
| Vercel | Frontend deployment |

---

## 🏗️ 4. Application Architecture

SupportHub follows a **Client-Server Architecture**.

### Architecture Diagram

```text
                      USER
                        |
                        v
               React.js Frontend
                    (Vite)
                        |
                        v
                     Axios
                        |
                        v
                Express.js Server
                        |
                        v
                    REST APIs
                        |
              ---------------------
              |                   |
              v                   v
          JWT Auth            Controllers
              |                   |
              ---------------------
                        |
                        v
                    Mongoose
                        |
                        v
                  MongoDB Atlas
```

### Frontend

The frontend is developed using React.js and Vite.

**Responsibilities:**
- Display the user interface.
- Handle user interactions.
- Manage application navigation.
- Send API requests using Axios.
- Display ticket information and dashboard statistics.

### Backend

The backend is developed using Node.js and Express.js.

**Responsibilities:**
- Handle HTTP requests.
- Manage authentication.
- Validate incoming requests.
- Process ticket-related operations.
- Communicate with MongoDB Atlas.
- Return API responses.

### Database

MongoDB Atlas is used as the cloud database.

Mongoose manages database schemas and communication between the backend and MongoDB.

---

## 📁 5. Project Folder Structure

```text
SupportHub/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── server.js
│   ├── app.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── package.json
│   └── .env.example
│
├── postman/
│   └── SupportHub.postman_collection.json
│
├── README.md
├── package.json
├── render.yaml
└── .gitignore
```

---

## ⚙️ 6. Setup and Installation Instructions

### Prerequisites

Install the following software before running the application:

1. Node.js
2. npm
3. Git
4. Visual Studio Code
5. MongoDB Atlas account

### Step 1: Clone the Repository

```bash
git clone https://github.com/Chakri-28Jerry/SupportHub.git
```

### Step 2: Navigate to the Project

```bash
cd SupportHub
```

### Step 3: Install Dependencies

Run the following command from the project root:

```bash
npm run install:all
```

This installs dependencies for both frontend and backend.

### Step 4: Configure Backend Environment Variables

Create a `.env` file inside the `backend` folder.

Add the following configuration:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
ADMIN_SETUP_SECRET=your_admin_setup_secret
```

Replace the example values with your actual configuration.

### Step 5: Configure Frontend Environment Variables

Create a `.env` file inside the `frontend` folder.

Add:

```env
VITE_API_URL=http://localhost:5000/api
```

> **Important:** Never upload `.env` files, database passwords, or secret keys to GitHub.

---

## ▶️ 7. Instructions to Run the Application

Start the backend and frontend in separate terminals.

### Terminal 1 – Start Backend

From the project root:

```bash
npm run dev:backend
```

Backend URL:

```text
http://localhost:5000
```

### Terminal 2 – Start Frontend

From the project root:

```bash
npm run dev:frontend
```

Frontend URL:

```text
http://localhost:5173
```

Open the application in your browser:

**http://localhost:5173**

### Backend Health Check

Open:

```text
http://localhost:5000/api/health
```

This endpoint checks the backend and database connection status.

---

## 📸 8. Screenshots and Demonstration

Application screenshots can be stored in a folder named `screenshots` in the project root.

### Recommended Screenshots

| Screenshot | Description |
|---|---|
| `dashboard.png` | Main user dashboard |
| `login.png` | Login page |
| `register.png


## 9. AI Development Experience – Code0

Code0 was used as an AI-assisted development tool during the development of SupportHub.

It helped with planning the application structure, understanding implementation requirements, and supporting development activities.

AI assistance was used as a development aid, while project configuration, command execution, and application behaviour were checked during development.

Specific Code0 Development Activities

## Activity 1: Project Architecture and Planning

What Code0 helped with:

Planning the SupportHub application architecture.

Identifying frontend and backend components.

Planning database schemas and API endpoints.

Understanding the authentication flow.

Independent Verification:

The proposed architecture was reviewed against the actual project structure and requirements.

## Outcome:

Developed a clearer understanding of the application's architecture and implementation approach.

## Activity 2: Project Setup and Git Initialization

What Code0 helped with:

Assisting with initial project setup.

Working with Git initialization.

Preparing the development environment.

Independent Verification:

The repository structure and Git status were checked through the terminal.

## Outcome:

The development environment and repository setup process were established.

