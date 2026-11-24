<div align="center">

<img src="griet logo.png" alt="GRIET Logo" width="110">

# 🎓 AttendanceAlert

**Smart attendance tracking for GRIET — snap a photo, we call the parents.**

Upload a photo of an attendance sheet, let OCR pick out the absentees, review the list, and trigger automated voice calls to parents in Telugu or English — all from one dashboard.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-mini--project-b01e28?style=for-the-badge)](https://mini-project-hruthik-reddy-allams-projects.vercel.app)
![Node](https://img.shields.io/badge/Node-24.x-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=flat-square&logo=vercel&logoColor=white)

</div>

---

## 🔗 Live App

**[mini-project-hruthik-reddy-allams-projects.vercel.app](https://mini-project-hruthik-reddy-allams-projects.vercel.app)**

## ✨ What it does

| Step | Action |
|---|---|
| 📸 **Upload** | Snap or drag-drop a photo of the attendance sheet |
| 🔍 **OCR Scan** | Google Cloud Vision reads roll numbers marked absent, cross-references your student database |
| ✅ **Review** | Confirm or edit the detected absentee list before anything goes out |
| 📞 **Auto-Call** | Twilio dials each parent with a localized voice message (Telugu / English) naming the student and date |
| 📊 **Live Status** | Watch call outcomes (completed / pending / failed) update in real time on the dashboard |

## 🎨 Design

The UI mirrors GRIET's own cream-and-crimson institutional look — warm ivory surfaces, crimson accents, and the college crest front and center on the login screen.

## 🛠️ Tech Stack

- **Backend** — Node.js, Express 5, PostgreSQL (Neon)
- **OCR** — Google Cloud Vision API (`DOCUMENT_TEXT_DETECTION`)
- **Voice Calls** — Twilio Programmable Voice
- **Auth** — JWT + bcrypt
- **Frontend** — Vanilla HTML/CSS/JS (served statically), plus a Vite/React app in [`frontend/`](frontend/)
- **Hosting** — Vercel (serverless function via [`api/index.js`](api/index.js) wrapping the Express app)

## 🚀 Local Setup

1. Install dependencies:
   ```bash
   cd server
   npm install
   ```

2. Copy `.env.example` to `server/.env` and fill in your credentials:

   | Variable | Purpose |
   |---|---|
   | `DATABASE_URL` | PostgreSQL connection string |
   | `JWT_SECRET` | Signing secret for auth tokens |
   | `REGISTRATION_CODE` | Invite code needed to register a faculty account (registration is disabled if unset) |
   | `GOOGLE_VISION_API_KEY` | Google Cloud Vision API key for OCR |
   | `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_PHONE_NUMBER` | Twilio voice calling |

3. Start the server:
   ```bash
   npm start
   ```

4. Open `http://localhost:3000` — the Express server also serves the static frontend from [`public/`](public/).

## 📁 Project Structure

```
attendance-alert/
├── api/             # Vercel serverless entrypoint
├── server/          # Express API — routes, controllers, services (OCR, voice)
├── public/          # Static faculty-facing frontend (cream GRIET theme)
├── frontend/        # Vite/React app (WIP)
└── README.md
```
