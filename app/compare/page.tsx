import { comparison } from "../../lib/comparison";
import Compare from "./Compare";
export default async function Page() {
  return <Compare {...await comparison()} />;
}
