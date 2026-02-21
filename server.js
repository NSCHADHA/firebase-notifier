const admin = require('firebase-admin');
const axios = require('axios');
const http = require('http');

// 🔧 Read service account from environment variable
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

const NTFY_TOPIC = 'Website-Online';
const ADMIN_USER_ID = 'user_p'; // your admin user ID

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://private-chat-fc584-default-rtdb.firebaseio.com"
});

const db = admin.database();
const presenceRef = db.ref('presence');

// Keep track of previous online states
const prevState = new Map();

presenceRef.on('child_changed', (snapshot) => {
  const userId = snapshot.key;
  const data = snapshot.val();
  const nowOnline = data?.online || false;
  const prevOnline = prevState.get(userId) || false;

  // Ignore admin user
  if (userId === ADMIN_USER_ID) return;

  if (nowOnline && !prevOnline) {
    const userName = data?.name || 'Someone';
    const time = new Date().toLocaleTimeString();

    axios.post(`https://ntfy.sh/${NTFY_TOPIC}`,
      `🔔 ${userName} is online at ${time}`,
      {
        headers: {
          'Title': 'User Online',
          'Priority': 'default',
          'Tags': 'bell'
        }
      }
    ).catch(console.error);
  }

  prevState.set(userId, nowOnline);
});

console.log('Firebase notifier started – watching presence changes...');

// 👇 Tiny HTTP server for Render
const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end('Firebase notifier running');
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`HTTP server listening on port ${PORT}`);
});