import { Suspense } from "react";
import LoginPage from "./page";

export default function LoginPageWrapper() {
  return (
    <Suspense fallback={<div className="reading-column px-4 py-16">Loading…</div>}>
      <LoginPage />
    </Suspense>
  );
}
