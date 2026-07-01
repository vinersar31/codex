import { redirect } from "next/navigation";

export default function Home() {
  // Codex is a single-page dashboard experience; send visitors straight to it.
  redirect("/dashboard");
}
