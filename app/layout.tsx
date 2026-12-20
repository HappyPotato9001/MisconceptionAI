import "@fontsource-variable/dm-sans";
import "@fontsource/caveat/600.css";
import "katex/dist/katex.min.css";
import "./style.css";
import { Shell } from "./shared";
export const metadata = {
  title: "MisconceptionAI | Find the first math misstep",
  description:
    "Check a student’s reasoning one step at a time, practice the skill, and turn shared misconceptions into classroom warm-ups. Try the bilingual guided demo.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell demo={!process.env.AI_API_KEY}>{children}</Shell>
      </body>
    </html>
  );
}
