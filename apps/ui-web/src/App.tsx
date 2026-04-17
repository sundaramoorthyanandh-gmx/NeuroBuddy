import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SignedIn, SignedOut, RedirectToSignIn } from '@clerk/clerk-react';
import { DashboardPage } from './features/chat/DashboardPage';
import { OnboardingPage } from './features/assistant/OnboardingPage';
import { UploadPage } from './features/upload/UploadPage';

export default function App() {
  return (
    <BrowserRouter>
      <SignedIn>
        <Routes>
          <Route path="/"            element={<DashboardPage />} />
          <Route path="/onboarding"  element={<OnboardingPage />} />
          <Route path="/upload"      element={<UploadPage />} />
          <Route path="*"            element={<Navigate to="/" replace />} />
        </Routes>
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </BrowserRouter>
  );
}
