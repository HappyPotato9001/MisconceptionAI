import {
  affine,
  equalRational,
  latex,
  parseExpression,
  type Expr,
} from "./expression";

type Binary = Extract<Expr, { kind: "binary" }>;
function operation(expr: Expr, ...ops: Binary["op"][]): expr is Binary {
  return expr.kind === "binary" && ops.includes(expr.op);
}
function binary(op: Binary["op"], left: Expr, right: Expr): Binary {
  return { kind: "binary", op, left, right };
}
const integer = (expr: Expr): expr is Extract<Expr, { kind: "number" }> =>
  expr.kind === "number" && /^\d+$/.test(expr.text);
const same = (a: Expr, b: Expr) => latex(a) === latex(b);
function equal(a: Expr, b: Expr): boolean {
  if (same(a, b)) return true;
  try {
    const x = affine(a),
      y = affine(b);
    return (
      equalRational(x.constant, y.constant) &&
      equalRational(x.coefficient, y.coefficient)
    );
  } catch {
    // For pattern recognition only, compare nonlinear trees structurally.
    // Constants within them may still be evaluated exactly.
    if (a.kind === "binary" && b.kind === "binary" && a.op === b.op)
      return (
        (equal(a.left, b.left) && equal(a.right, b.right)) ||
        ((a.op === "+" || a.op === "*") &&
          equal(a.left, b.right) &&
          equal(a.right, b.left))
      );
    return "arg" in a && "arg" in b && a.kind === b.kind && equal(a.arg, b.arg);
  }
}
function scalar(expr: Expr): boolean {
  try {
    return affine(expr).coefficient.n === 0n;
  } catch {
    return false;
  }
}
function substitutions(tree: Expr, replace: (e: Expr) => Expr[]): Expr[] {
  const variants = replace(tree);
  if (tree.kind === "binary")
    return variants.concat(
      substitutions(tree.left, replace).map((left) => ({ ...tree, left })),
      substitutions(tree.right, replace).map((right) => ({ ...tree, right })),
    );
  if ("arg" in tree)
    return variants.concat(
      substitutions(tree.arg, replace).map((arg) => ({ ...tree, arg })),
    );
  return variants;
}
function distribution(tree: Expr): Expr[] {
  if (!operation(tree, "*")) return [];
  const group = scalar(tree.left) ? tree.right : tree.left;
  const factor = group === tree.right ? tree.left : tree.right;
  if (!operation(group, "+", "-") || !scalar(factor)) return [];
  const left = binary("*", factor, group.left),
    right = binary("*", factor, group.right);
  return [
    left,
    right,
    binary(group.op, left, group.right),
    binary(group.op, group.left, right),
  ];
}
function wrongOrder(e: Expr): Expr[] {
  if (!operation(e, "+", "-")) return [];
  const results: Expr[] = [];
  if (operation(e.right, "*", "/", "^"))
    results.push(
      binary(e.right.op, binary(e.op, e.left, e.right.left), e.right.right),
    );
  if (operation(e.left, "*"))
    results.push(binary("*", e.left.left, binary(e.op, e.left.right, e.right)));
  if (operation(e.left, "/"))
    results.push(binary("/", e.left.left, binary(e.op, e.left.right, e.right)));
  return results;
}

function fractionProduct(e: Expr): [Binary, Binary] | null {
  if (operation(e, "*") && operation(e.left, "/") && operation(e.right, "/"))
    return [e.left, e.right];
  // Slash and multiplication associate to the left in a typed expression.
  // A/B*C/D is equivalent to (A/B)*(C/D).
  if (
    operation(e, "/") &&
    operation(e.left, "*") &&
    operation(e.left.left, "/")
  )
    return [e.left.left, binary("/", e.left.right, e.right)];
  return null;
}

function isolatedTerm(
  e: Expr,
): { term: Expr; op: Binary["op"]; value: Expr } | null {
  if (e.kind !== "binary" || e.op === "^") return null;
  const { left, right, op } = e;
  const inverse = { "+": "-", "-": "+", "*": "/", "/": "*" } as const;
  if (!scalar(left) && scalar(right))
    return { term: left, op: inverse[op], value: right };
  if ((op === "+" || op === "*") && scalar(left) && !scalar(right))
    return { term: right, op: inverse[op], value: left };
  return null;
}

function oneSided(from: Expr[], to: Expr[]) {
  return from.some((side, i) => {
    const isolation = isolatedTerm(side);
    if (!isolation || equal(from[0], to[0]) === equal(from[1], to[1]))
      return false;
    const other = from[1 - i];
    return (
      equal(isolation.term, to[i]) ||
      (equal(side, to[i]) &&
        equal(binary(isolation.op, other, isolation.value), to[1 - i]))
    );
  });
}

const numericLiteral = (e: Expr) =>
  e.kind === "number" || (e.kind === "neg" && e.arg.kind === "number");

// Rules generate a mathematically meaningful wrong operation and compare its
// result with the actual transition. They identify visible evidence, not intent.
function rewrites(skill: number, e: Expr): Expr[] {
  switch (skill) {
    case 0:
      return distribution(e);
    case 1:
      if (
        operation(e, "+") &&
        operation(e.left, "/") &&
        operation(e.right, "/")
      )
        return [
          binary(
            "/",
            binary("+", e.left.left, e.right.left),
            binary("+", e.left.right, e.right.right),
          ),
        ];
      return [];
    case 11: {
      const factors = fractionProduct(e);
      if (!factors) return [];
      const [left, right] = factors;
      const product = binary("*", left.left, right.left);
      return [
        binary("/", product, binary("+", left.right, right.right)),
        binary(
          "/",
          binary("+", left.left, right.left),
          binary("*", left.right, right.right),
        ),
        binary("/", product, left.right),
        binary("/", product, right.right),
      ];
    }
    case 2:
      if (e.kind === "neg" && e.arg.kind === "neg") return [e.arg];
      if (e.kind === "neg" && operation(e.arg, "+", "-")) {
        const { op, left, right } = e.arg;
        return [
          binary(op, { kind: "neg", arg: left }, right),
          binary(op, left, { kind: "neg", arg: right }),
        ];
      }
      if (operation(e, "-") && e.right.kind === "neg")
        return [binary("-", e.left, e.right.arg)];
      if (
        operation(e, "*", "/") &&
        e.left.kind === "neg" &&
        e.right.kind === "neg"
      )
        return [{ kind: "neg", arg: binary(e.op, e.left.arg, e.right.arg) }];
      return [];
    case 3:
      return wrongOrder(e);
    case 5:
      if (operation(e, "+", "-") && scalar(e.left) !== scalar(e.right)) {
        const term = scalar(e.left) ? e.right : e.left;
        const constant = term === e.right ? e.left : e.right;
        if (
          operation(term, "*") &&
          term.right.kind === "variable" &&
          scalar(term.left)
        ) {
          const coefficient =
            term === e.right
              ? binary(e.op, constant, term.left)
              : binary(e.op, term.left, constant);
          return [binary("*", coefficient, term.right)];
        }
      }
      return [];
    case 6:
      if (
        operation(e, "*") &&
        operation(e.left, "^") &&
        operation(e.right, "^") &&
        same(e.left.left, e.right.left)
      ) {
        const exponents = binary("*", e.left.right, e.right.right);
        if (integer(e.left.right) && integer(e.right.right))
          return [
            binary("^", e.left.left, {
              kind: "number",
              text: String(
                BigInt(e.left.right.text) * BigInt(e.right.right.text),
              ),
            }),
          ];
        return [binary("^", e.left.left, exponents)];
      }
      return [];
    case 7:
      return operation(e, "/") && operation(e.right, "/")
        ? [binary("*", e.left, e.right)]
        : [];
    case 8:
      if (
        operation(e, "+", "-") &&
        e.left.kind === "number" &&
        e.right.kind === "number"
      ) {
        const a = e.left.text.split(".")[1] ?? "",
          b = e.right.text.split(".")[1] ?? "";
        if (a && b && a.length !== b.length) {
          const align = (text: string) => ({
            kind: "number" as const,
            text:
              text +
              "0".repeat(
                Math.max(a.length, b.length) -
                  (text.split(".")[1]?.length ?? 0),
              ),
          });
          const shift = (text: string) => {
            const [whole, fractional] = text.split(".");
            return align(
              whole +
                "." +
                "0".repeat(Math.abs(a.length - b.length)) +
                fractional,
            );
          };
          const variants: Expr[] = [
            binary(
              e.op,
              a.length < b.length ? shift(e.left.text) : e.left,
              b.length < a.length ? shift(e.right.text) : e.right,
            ),
          ];
          // Combining whole and fractional columns independently can also
          // attach the sign of the whole column to the fractional difference.
          if (e.op === "-") {
            const whole =
              BigInt(e.left.text.split(".")[0] || "0") -
              BigInt(e.right.text.split(".")[0] || "0");
            const part = BigInt(a) - BigInt(b);
            if (whole < 0n && part >= 0n)
              variants.push(
                parseExpression(
                  whole +
                    "." +
                    String(part).padStart(Math.max(a.length, b.length), "0"),
                ),
              );
          }
          return variants;
        }
      }
      return [];
    case 10: {
      const group =
        operation(e, "^") && e.right.kind === "number" && e.right.text === "2"
          ? e.left
          : operation(e, "*") && same(e.left, e.right)
            ? e.left
            : null;
      if (group && operation(group, "+", "-")) {
        const two = { kind: "number", text: "2" } as const;
        const square = (term: Expr) =>
          operation(term, "*")
            ? binary(
                "*",
                binary("^", term.left, two),
                binary("^", term.right, two),
              )
            : binary("^", term, two);
        return [binary("+", square(group.left), square(group.right))];
      }
      return [];
    }
    case 12:
      return e.kind === "abs" ? [e.arg] : [];
    default:
      return [];
  }
}

function contextPattern(before: string, after: string) {
  const percent = /^(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)$/i.exec(before);
  const mean = /^(?:mean|\\operatorname\{mean\})\((\d+(?:,\s*\d+)+)\)$/i.exec(
    before,
  );
  const ratio = /^(\d+):(\d+)\s*=\s*(\d+):([a-z])$/i.exec(before);
  const area = /^area of (?:a )?(\d+)\s*(?:by|×|x)\s*(\d+)\s+rectangle$/i.exec(
    before,
  );
  try {
    if (
      percent &&
      equal(
        parseExpression(percent[1] + "*" + percent[2]),
        parseExpression(after),
      )
    )
      return 9;
    if (mean) {
      const values = mean[1].split(",");
      const attempted = parseExpression(after);
      if (
        operation(attempted, "/") &&
        equal(attempted.left, parseExpression(values.join("+"))) &&
        attempted.right.kind === "number" &&
        Number(attempted.right.text) !== values.length
      )
        return 13;
    }
    if (ratio) {
      const [lhs, rhs, extra] = after.split("=");
      if (
        !extra &&
        lhs?.trim() === ratio[4] &&
        rhs &&
        !equal(
          parseExpression(rhs),
          parseExpression(ratio[2] + "*" + ratio[3] + "/" + ratio[1]),
        )
      )
        return 14;
    }
    if (
      area &&
      equal(
        parseExpression("2*(" + area[1] + "+" + area[2] + ")"),
        parseExpression(after),
      ) &&
      !equal(parseExpression(area[1] + "*" + area[2]), parseExpression(after))
    )
      return 15;
  } catch {
    /* Context alone is insufficient evidence. */
  }
  return null;
}

export function errorPatterns(before: string, after: string): number[] {
  const context = contextPattern(before, after);
  if (context !== null) return [context];
  try {
    const from = before.split("=").map(parseExpression),
      to = after.split("=").map(parseExpression);
    if (
      from.length !== to.length ||
      from.length > 2 ||
      from.every((e, i) => equal(e, to[i]))
    )
      return [];
    const skills = [0, 1, 2, 3, 5, 6, 7, 8, 10, 11, 12].filter((skill) =>
      from.some(
        (tree, i) =>
          from.every((e, j) => i === j || equal(e, to[j])) &&
          substitutions(tree, (e) => rewrites(skill, e)).some((candidate) =>
            equal(candidate, to[i]),
          ),
      ),
    );
    if (skills.length) return skills;
    if (from.length === 2 && oneSided(from, to)) return [4];
    if (
      from.some(
        (e, i) =>
          from.every((side, j) => i === j || equal(side, to[j])) &&
          operation(e, "+", "-", "*", "/") &&
          numericLiteral(e.left) &&
          numericLiteral(e.right) &&
          numericLiteral(to[i]) &&
          !equal(e, to[i]),
      )
    )
      return [16];
  } catch {
    /* The step checker independently decides what it can verify. */
  }
  return [];
}
