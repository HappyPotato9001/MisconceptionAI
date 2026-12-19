import "@fontsource-variable/dm-sans";
import "@fontsource/caveat/600.css";
import "katex/dist/katex.min.css";
import "./style.css";
import { Shell } from "./shared";
export const metadata = { title: "MisconceptionAI | Math workspace" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell demo={!process.env.AI_API_KEY}>{children}</Shell>
      </body>
    </html>
  );
}
