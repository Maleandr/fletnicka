# Firebase setup (login + cloud backup)

This takes about 10 minutes and runs on the free **Spark** plan, so no credit card is needed.
Once it's done, the app asks for an email and password, and progress is shared between all devices that use the same account.
Each device asks for the password only once and then stays signed in.

## 1. Create the project
1. Open https://console.firebase.google.com and click **Create a project**.
2. Name it, for example `fletnicka`. You can turn Google Analytics **off**.

## 2. Login (Authentication)
1. In the left menu, go to **Build → Authentication → Get started**.
2. On the **Sign-in method** tab, choose **Email/Password**, turn on **Enable**, and click **Save**. Leave "Email link" off.
3. On the **Users** tab, click **Add user**. Enter the family email and the password you chose. This is the only place the password is stored; it is never in the code.
4. On the **Settings** tab:
   - Under **User actions**, untick **Enable create (sign-up)**, so nobody else can create an account.
   - Under **Authorized domains**, click **Add domain** and add `fletnicka.vlastimilvenclik.cz` and `maleandr.github.io`. `localhost` is already there.

## 3. Database (Firestore)
1. Go to **Build → Firestore Database → Create database**.
2. Pick the location `eur3 (europe-west)` and choose **Start in production mode**.
3. On the **Rules** tab, replace the contents with the text of [firestore.rules](firestore.rules) and click **Publish**.

## 4. Connect the app
1. Go to **⚙️ Project settings → General**. Under **Your apps**, click the **</>** (Web) icon.
2. Name the app `fletnicka`. Leave "Firebase Hosting" unticked. Click **Register app**.
3. Copy the `firebaseConfig = { ... }` object into [js/firebase-config.js](js/firebase-config.js), in place of `null`:
   ```js
   window.FIREBASE_CONFIG = { apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...", messagingSenderId: "...", appId: "..." };
   ```
4. Commit and push. Within a minute the website will ask for a login.

These config values are **not secret**; Firebase puts them in every web app. The data is protected by the login and the Firestore rules, which only let a signed-in user read their own document.

## How it works
- Progress is saved in the browser and, about every 15 seconds and when the page is left, also in Firestore (`users/{uid}`).
- When the app opens or the tab is shown again, it downloads changes from other devices and **merges** them. Nothing is lost: it keeps the best stars from each device and the newest name and settings.
- You can sign out under **Pro rodiče → Účet a záloha**. Signing out also removes the progress from that device, but it stays in the cloud.
- To change or reset the password, use **Authentication → Users** in Firebase, or "Zapomenuté heslo" on the login screen.
