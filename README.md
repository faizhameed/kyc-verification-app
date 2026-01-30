# KYC Registration App

Monorepo: **server** (Node.js + Express) and **client** (Expo React Native, TypeScript).

## Quick start

### Backend

```bash
cd server
npm install
cp .env.example .env   # optional: set PORT, JWT_SECRET
npm run dev
```

Server runs at `http://localhost:3000` (or your configured PORT).

### Mobile (iOS Simulator)

1. Set API URL for the simulator (optional; defaults to `http://localhost:3000`):

   ```bash
   cd client
   cp .env.example .env
   # Edit .env: EXPO_PUBLIC_API_URL=http://localhost:3000
   ```

2. Start Expo and open iOS Simulator:

   ```bash
   cd client
   npm install
   npm run ios
   ```

   Or run `npm start` and press `i` in the terminal to open iOS Simulator.

3. Run tests in client side
   `cd client && npm test`

### Features

- **Auth:** Login, Register, JWT session (access + refresh), secure token storage
- **Theme:** Light / dark with persist; theme toggle uses Material icon (dark-mode / light-mode) in header
- **KYC:** Profile, document ID, address, consents; verification status (NOT_STARTED, IN_PROGRESS, APPROVED, REJECTED, MANUAL_REVIEW)
