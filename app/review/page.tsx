import { reviewDeck } from "../../lib/evaluation";
import Review from "./Review";
export default async function Page() {
  return <Review cases={await reviewDeck()} />;
}
