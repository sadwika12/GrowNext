# GrowNext 🌱

**GrowNext — Discover Opportunities. Grow Your Future.**

GrowNext is a platform built to help college students discover and explore career opportunities in one place. It brings internships, jobs, hackathons, coding competitions, and research opportunities together, making it easier for students to find opportunities that match their interests and skills.

### 💡 The Idea Behind GrowNext

Many students miss valuable opportunities because information is scattered across different websites, social media platforms, college groups, and company career pages.

GrowNext aims to solve this problem by providing a single platform where students can discover opportunities, save interesting listings, track their applications, and stay organized throughout their career journey.

The goal is simple: **Make opportunities easier to find and help students take the next step towards their future.**

## ✨ Key Features

### Student
- Discover internships, jobs, hackathons, competitions, and research opportunities.
- Search and filter opportunities based on type, skills, and deadlines.
- Save opportunities and track application progress.
- Manage profiles, skills, and resumes.
- Submit new opportunities for admin approval.
- Report incorrect or expired listings.
- Receive in-app notifications.

### Employer
- Create and manage job listings.
- View applicants and their resumes.
- Track and update application statuses.

### Admin
- Manage users and opportunities.
- Create, update, and delete listings.
- Approve or reject student-submitted opportunities.
- Review reported listings.
- Monitor platform activities.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL, Prisma ORM |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| Deployment | Vercel, Render, Neon |

## 📁 Project Structure

```text
GrowNext/
├── backend/
│   ├── prisma/
│   └── src/
│       ├── config/
│       ├── middleware/
│       └── modules/
├── frontend/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       └── pages/
├── DEPLOYMENT.md
├── DEVELOPMENT_GUIDE.md
└── API_TESTING_GUIDE.md
```

## 🚀 Getting Started

**Prerequisites:** Node.js 20+ and PostgreSQL.

### 1. Clone the repository

```bash
git clone https://github.com/sadwika12/GrowNext.git
cd GrowNext
```

### 2. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` and configure the required environment variables.

Run database migrations, seed the database, and start the backend:

```bash
npx prisma migrate dev
npm run db:seed
npm run dev
```

### 3. Setup Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` to access the application.

## 🌐 Live Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** Neon PostgreSQL

Refer to [DEPLOYMENT.md](DEPLOYMENT.md) for deployment instructions.

## 🔮 Future Improvements

- Cloud-based resume storage.
- Email verification and password recovery.
- Email notifications and deadline reminders.
- Personalized opportunity recommendations.
- Automated testing.

## 👩‍💻 Author

**Yagna Bollineni**  
B.Tech Computer Science and Engineering  
RGUKT Nuzvid

---

**GrowNext — Find opportunities. Take action. Grow beyond limits.**
