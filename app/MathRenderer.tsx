"use client";
import { Component, ReactNode } from "react";
import katex from "katex";
class Boundary extends Component<{ source: string; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <span tabIndex={0} className="formula">
        {this.props.source}
      </span>
    ) : (
      this.props.children
    );
  }
}
function Render({ s }: { s: string }) {
  try {
    const html = katex.renderToString(s.replaceAll("−", "-"), {
      throwOnError: true,
      maxSize: 5,
      maxExpand: 100,
      strict: "ignore",
      trust: false,
    });
    return (
      <span
        tabIndex={0}
        className="formula"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  } catch {
    return (
      <span tabIndex={0} className="formula">
        {s}
      </span>
    );
  }
}
export function MathLine({ s }: { s: string }) {
  return (
    <Boundary key={s} source={s}>
      <Render s={s} />
    </Boundary>
  );
}
