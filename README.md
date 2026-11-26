# TablePay
1. npm install
2. npm run dev      (opens http://localhost:5173/pos)
3. npm run build    (production build in /dist)
Deploy: push to GitHub and import in Vercel (vercel.json already handles SPA routing).
Firebase: Console > Firestore Database > Create database > Rules: allow read, write on /tables/{id} (test mode for the demo).
