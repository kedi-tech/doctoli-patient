# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npm start
   ```

   This serves the project for [Expo Go](https://expo.dev/go) (`expo start --go`), so the QR
   code can be scanned straight from the Expo Go app — no build step. Every native module this
   app uses (camera, secure store, native tabs, reanimated, svg) ships inside Expo Go, so the
   whole flow — signup, prescription capture, quote, payment, the pharmacy counter — runs there.

   Two things behave differently in Expo Go, by design of the sandbox rather than by defect:
   the permission prompt says "Expo Go" instead of DÔCTÔLI (the strings in `app.json` only reach
   a real build), and secure-store data is scoped to Expo Go, so a session started there does
   not carry over to a built app.

   For a development build instead — which is what `android/` and `expo run:android` produce —
   use:

   ```bash
   npm run start:dev-client
   ```

In the output, you'll find options to open the app in a

- [Expo Go](https://expo.dev/go)
- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
