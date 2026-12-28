import type { ReactNode } from "react";
import { Brand } from "./Brand";

export const AuthPage = ({ line, children }: { line: ReactNode; children: ReactNode }) => (
  <div className="auth">
    <div className="auth-side"><Brand /><p className="flared" aria-hidden>{line}</p></div>
    <main className="auth-form">{children}</main>
  </div>
);
