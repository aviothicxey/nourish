# Nourish 🍃
### Recipe Sharing & Food Community Platform

Nourish is a recipe-sharing and food community platform where users can discover delicious recipes, share their own creations, publish food blogs, and connect with other food enthusiasts.

Built using the MERN stack, Nourish provides an interactive platform for food lovers to explore, create, and share their culinary experiences.

## ✨ Features

- **Recipe Discovery:** Browse, search, and explore recipes shared by the community.
- **Recipe Management:** Create, edit, delete, and manage personal recipes.
- **Food Blogs:** Read and publish food-related blogs.
- **Community Feed:** Explore community activities and discover creators.
- **User Profiles:** View profiles and follow or unfollow other creators.
- **Comments:** Interact with recipes through comments.
- **Broadcast Channels:** Share updates and messages with community members.
- **Notifications:** Stay updated with community activities.
- **Saved Recipes:** Save favourite recipes for easy access.
- **Authentication:** Secure user authentication and authorization.
- **Image Uploads:** Upload recipe and profile images using Cloudinary.
- **Admin Dashboard:** Administrative tools for managing platform resources.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MongoDB | Database |
| Mongoose | Database modeling |
| JWT | Authentication |
| Bcrypt | Password hashing |
| Cloudinary | Image storage |
| Multer | File uploads |
| Clerk | Optional authentication integration |
| Vite | Frontend build tool |
| Vercel | Frontend deployment |

## 📁 Project Structure

```text
nourish-main/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── app.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── data/
    │   ├── pages/
    │   ├── services/
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    └── package.json
```

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB
- Cloudinary account
- Clerk credentials (optional)

### 1. Clone the Repository

```bash
git clone <repository-url>
cd nourish-main
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

FRONTEND_URL=http://localhost:5173
```

Start the backend server:

```bash
npm start
```

Backend runs at:

`http://localhost:5000`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend directory.

```env
VITE_API_URL=http://localhost:5000
VITE_CLERK_PUBLISHABLE_KEY=
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## 📌 Available Scripts

### Frontend

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production application |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |

### Backend

| Command | Description |
|---|---|
| `npm start` | Start backend server |

## 🔗 API Routes

| Endpoint | Description |
|---|---|
| `/api/auth` | Authentication and user operations |
| `/api/recipes` | Recipe management |
| `/api/blogs` | Blog management |
| `/api/community` | Community, comments, follows, notifications and broadcasts |
| `/api/uploads` | Image upload operations |
| `/api/admin` | Administrative operations |

## 🌐 Deployment

The frontend and backend are deployed separately.

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
- **Image Storage:** Cloudinary

Configure the appropriate production environment variables before deployment.

## 🔐 Security

- Environment variables are used to protect sensitive credentials.
- Passwords are hashed using bcrypt.
- JWT is used for authentication.
- Protected routes enforce authentication and authorization.
- Cloudinary secret credentials remain on the backend.

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Commit your changes.
5. Submit a pull request.

#Nourish #MERNStack #RecipeSharing #FoodCommunity #WebDevelopment
