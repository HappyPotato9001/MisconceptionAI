import { clean, equivalent, signature, close } from "./math";

// Keep the student's notation for display. Only the checker uses canonical x.
export function stepReader() {
  let variable = "";
  let previous = "";
  return (source: string) => {
    if (/\d\s+\d/.test(source)) throw Error();
    const raw = source.replace(/\\[a-z]+|[a-z]/gi, (token) => {
      if (token.startsWith("\\")) return token;
      if (variable && variable !== token) throw Error();
      variable = token;
      return "x";
    });
    let line = clean(raw).replace(/(^|[^\d.])\.(?=\d)/g, "$10.");
    if (previous && !previous.includes("=") && line.startsWith("="))
      line = line.slice(1);
    const before = previous;
    let valid = true;
    // A numeric equality has two obligations: its left side must carry
    // forward the previous quantity, and its right side must equal it.
    if (line.includes("=") && !line.includes("x")) {
      const [left, right, ...rest] = line.split("=");
      if (!left || !right || rest.length) throw Error();
      valid = equivalent(left, right) && (!before || equivalent(before, left));
      previous = right;
      return { valid, before: before || left, current: right, line };
    }
    const sig = signature(line);
    valid =
      !(sig[0] === 2 && !close(sig[1], 0)) &&
      (!before || equivalent(before, line));
    previous = line;
    return { valid, before: before || line, current: line, line };
  };
}
