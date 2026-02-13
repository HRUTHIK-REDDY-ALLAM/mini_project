# Attendance Alert

Smart attendance system with face recognition, alerts, and admin dashboard.

## Tech Stack

- **Backend:** Node.js, Express, PostgreSQL
- **Face Recognition:** Google Cloud Vision API
- **Alerts:** Twilio SMS
- **Auth:** JWT + bcrypt

## Setup

1. Install dependencies:
   ```bash
   cd server
   npm install
   ```

2. Configure `.env` — copy `.env.example` and fill in your credentials.

3. Place your Google Cloud credentials JSON in `server/google-credentials.json`.

4. Start the server:
   ```bash
   npm start
   ```

## Project Structure

```
attendance-alert/
├── server/          # Express API server
├── public/          # Static frontend files
└── README.md
```
