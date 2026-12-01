import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="phone" />
      <Stack.Screen name="otp" />
      {/* No back gesture once the phone is verified: the session's stage is
          what decides where someone is, so letting them swipe back to a step
          the server considers finished only creates a dead end. */}
      <Stack.Screen name="consent" options={{ gestureEnabled: false }} />
      <Stack.Screen name="profile" options={{ gestureEnabled: false }} />
      <Stack.Screen name="insurance" options={{ gestureEnabled: false }} />
      <Stack.Screen name="insurance-photo" />
      <Stack.Screen name="insurance-review" />
    </Stack>
  );
}
