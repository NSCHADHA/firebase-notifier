const admin = require('firebase-admin');
const axios = require('axios');

// 🔧 CONFIGURATION – REPLACE THESE WITH YOUR OWN
const serviceAccount = {
  type: "service_account",
  project_id: "private-chat-fc584",
  private_key_id: "e7dc5dfad57642972550efb5b40da54513ced7eb",
  private_key: "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDHncvEVoxRnsz1\nl8Q/44wDekB83gfdt8yoUhxyqgGHRrBvF9m7XNkIpljtF+5zYCX9V1ke9KAzOxnM\n4JmMN7a86EBEo+BZfBPCqVo3ISdQvbDojG6Co3XplILP2RN456N29FDjITL2icyf\n0LsBy8jHSTKUdZgU+8vIiojhr9Brav6KqAIeOpuos5aPdhCb5VwUDTwNuo//AMEY\n4jGbIXhCqIURFOn5oAwOVY3qzz4G3j/T7ykiKBNyYFMCVPxsAvGjUCkPs2mC7hqR\n+g5cQ75jYduI+X/X8ZiOrKQYP2oj+jSW2YCvlZTxKY767STSGtb3BluHlZBjZ9X6\nvMs16YXjAgMBAAECggEADaVjtOQpxLnZzxkOvHaRlfp5U0/zMumjhW1sYaMhMzgJ\nsn6FG8IVwC0HCHMWkcj+SXRhzk29o3yKn5V9fOo666BNv6OB7PwgQ0vds/kbPYsw\nmQuVazuoQU1hJ+5YeDwPOH/5OGqGyyqebd2qFLRZ4TqUYs73+sjZcVGVi/NZIltx\nXcEkAcs+qxJOM/0m1IiXZezzcdauqvkt+CkPnXhSxi40sBWrxe8TgBQKvehpj8NF\nD/GnC0+uZ2lQmorKn029bbeQoLk4G7lVvNwOZSn+175wHfmYiFoLeWuUL1VupFv+\nYWJzE+OHrrmfAW1ruwQSb7c2mmTBhl++QfCQ2SWbEQKBgQDvq0KzXe4d5yhEKUIi\noO4yfhzcUrI6iexoR13a9z4avZBQik2ypBL+1excRO5kJVxD9hBdE5X0koPnMYzR\n4aUlEbQxsNHBLPH35fP6+A+rJmuOgJm98+40pMc+kBzDu4cT4hqAame+ZIqxqEfY\nNWIiPiSEIjvRzcOPzqOq7lPZCwKBgQDVN92c7yx6SWQejmAEml/QJ4kN9qJSI9ia\ntGKU0v+Fgx5fV53vR6yrz2bZm+pplCksyhfbq3Kywnvu5GSJ0n21yhZLn+p3ft89\n5NgqhUnG0niIF5nonKhgLzRIwstryFRAqP8QLn5xHFV9KhMXT0MP/7L06gheshf7\nPsJDGDB9iQKBgDimj56cLkOtNwxdgD91MLiIrMO7XFuP7Gx9qgau+GQTuMAA4Pq/\n46mO4U6yEHNljViXGikWDxT/aORGBxY5MvL/K0uvkvUJbax+E1yYNAPtkfDeHvkS\nZpTU+i+kmtf9RKGDiWYfQKR1WX9C2rCVdbvIWpNNEDy4WWhtnKwzp2gfAoGBAM53\nqIvdNu67vs2wBN6wNnO0tQzmdUyhFZDJeGSw5Wp+C507lN4uQ9Cjp+61Aot2Q2Dx\n2aSIIytjFOvCEnE7eSveIzTcCAnqu3aN8Z1LMKPtD3aJlCoh+RIa48BJkP4wIRX0\nD/m1bA9P5qCra4043bHSY5KyRaSdRIewwCCEfgAxAoGAD7TAaPaN1lw62nKbP7GW\nXBIdZyas3F1Kf92+bgZhzQyKbABoEs9rm4IY/R11MOb6UHrN5iZFiKEeRLFplgth\npB8i46v2WPgzWGv2jkukal+ZuCcUz/j3UwPrQL6T8UFVuyVniucOQwMmk6WN7HLH\nZk8Z3gAJh7PBDV3Fam61w1I=\n-----END PRIVATE KEY-----\n",
  client_email: "firebase-adminsdk-fbsvc@private-chat-fc584.iam.gserviceaccount.com",
  client_id:"108164540268450651483",
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
  auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
  client_x509_cert_url:"https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40private-chat-fc584.iam.gserviceaccount.com",
};

const NTFY_TOPIC = 'Website-Online';       // your ntfy topic
const ADMIN_USER_ID = 'user_p';             // your admin user ID (from Firebase /presence)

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