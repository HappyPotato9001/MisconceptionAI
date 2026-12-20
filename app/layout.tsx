import "@fontsource-variable/dm-sans";
import "@fontsource/caveat/600.css";
import "katex/dist/katex.min.css";
import "./style.css";
import "./learn/learning.css";
import "./learn/visual.css";
import { Shell } from "./shared";
export const metadata = {
  title: "MisconceptionAI | Find the first math misstep",
  description:
    "Scan math, explore 12 interactive lessons, practice 48 skills, and turn shared misconceptions into classroom warm-ups. Try the bilingual guided demo.",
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
