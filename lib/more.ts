// Keep answer and example generation on the server.
export function more(id: number, a: number, b: number, challenge: boolean) {
  const c = b + 1,
    d = a + b,
    sign = challenge ? -1 : 1;
  const make = (prompt: string, answer: number, ...steps: string[]) => ({
    prompt,
    answer,
    steps: [...steps, String(answer)],
  });
  switch (id) {
    case 17:
      return make(
        a + "\\times " + c,
        a * c,
        a + "\\times (" + b + "+1)",
        a * b + "+" + a,
      );
    case 18: {
      const divisor = a + 2,
        r = 1 + (b % (divisor - 1)),
        total = divisor * c + r;
      return make(
        total + "\\div " + divisor + "=" + c + "\\text{ remainder }\\square",
        r,
        divisor + "\\times " + c + "=" + divisor * c,
        total + "-" + divisor * c,
      );
    }
    case 19:
      return make(
        "\\sqrt{" + d * d + "}",
        d,
        d + "\\times " + d + "=" + d * d,
        "\\sqrt{" + d + "^2}",
      );
    case 20:
      return make(
        "\\frac{" + b + "}{" + c + "}=\\frac{\\square}{" + c * a + "}",
        a * b,
        c * a + "\\div " + c + "=" + a,
        b + "\\times " + a,
      );
    case 21:
      return make(
        "\\frac{" +
          (d - 1) +
          "}{" +
          d +
          "}-\\frac{1}{" +
          c +
          "}=\\frac{\\square}{" +
          d * c +
          "}",
        (d - 1) * c - d,
        "\\frac{" +
          (d - 1) * c +
          "}{" +
          d * c +
          "}-\\frac{" +
          d +
          "}{" +
          d * c +
          "}",
        (d - 1) * c + "-" + d,
      );
    case 22: {
      const price = a * 20,
        rate = b * 5;
      return make(
        price + "\\text{ with }" + rate + "\\%\\text{ off}",
        price - a * b,
        price + "\\times \\frac{" + rate + "}{100}=" + a * b,
        price + "-" + a * b,
      );
    }
    case 23: {
      const right = sign * a * b + c;
      return make(
        b + "x+" + c + "=" + right + "\\quad x=\\square",
        sign * a,
        b + "x=" + right + "-" + c,
        "x=\\frac{" + sign * a * b + "}{" + b + "}",
      );
    }
    case 24: {
      const y = b + sign * a * c;
      return make(
        "(" + b + "," + b + "),\\;(" + (b + c) + "," + y + ")\\quad m=\\square",
        sign * a,
        "\\frac{" + y + "-" + b + "}{" + (b + c) + "-" + b + "}",
        "\\frac{" + sign * a * c + "}{" + c + "}",
      );
    }
    case 25: {
      const step = b * sign;
      return make(
        [a, a + step, a + step * 2].join(",\\;") + ",\\;\\square",
        a + step * 3,
        a + step + "-" + a + "=" + step,
        a + step * 2 + (step > 0 ? "+" : "") + step,
      );
    }
    case 26:
      return make(
        "\\triangle:\\;" +
          a * 5 +
          "^\\circ,\\;" +
          b * 10 +
          "^\\circ,\\;\\square^\\circ",
        180 - a * 5 - b * 10,
        a * 5 + "+" + b * 10 + "=" + (a * 5 + b * 10),
        "180-" + (a * 5 + b * 10),
      );
    case 27:
      return make(
        "\\triangle:\\;b=" + 2 * a + ",\\;h=" + c + ",\\;A=\\square",
        a * c,
        "\\frac{" + 2 * a + "\\times " + c + "}{2}",
        a + "\\times " + c,
      );
    case 28:
      return make(
        a + "\\times " + b + "\\times " + c + "\\quad V=\\square",
        a * b * c,
        a + "\\times " + b + "=" + a * b,
        a * b + "\\times " + c,
      );
    case 29:
      return make(
        "\\operatorname{median}(" +
          [d + c, d - 1, d + b, d - b, d].join(",") +
          ")",
        d,
        [d - b, d - 1, d, d + b, d + c].join(",\\;"),
        [d - 1, d, d + b].join(",\\;"),
      );
    case 30:
      return make(
        "\\operatorname{range}(" +
          [a + b, b - 1, d + c, b, a + b - 1].join(",") +
          ")",
        d + c - b + 1,
        "\\min=" + (b - 1) + ",\\;\\max=" + (d + c),
        d + c + "-" + (b - 1),
      );
    case 31: {
      const total = d * c;
      return {
        prompt: "\\{1,\\ldots," + total + "\\}\\quad P(X\\le " + d + ")",
        answer: d / total,
        steps: ["\\frac{" + d + "}{" + total + "}", "\\frac{1}{" + c + "}"],
      };
    }
    default:
      throw Error("Unknown skill");
  }
}
