import React from 'react';
import { Redirect } from 'expo-router';

export default function SignUp() {
  // Redirect to sign-in since we handle everything there
  return <Redirect href="/(auth)/sign-in" />;
}
