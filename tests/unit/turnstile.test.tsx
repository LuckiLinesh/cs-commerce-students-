import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import Turnstile from "@/components/Turnstile";

describe("Turnstile captcha widget", () => {
  it("renders nothing and loads no third-party script when no site key is configured", () => {
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    vi.resetModules();
    const { container } = render(<Turnstile onToken={() => {}} />);
    expect(container).toBeEmptyDOMElement();
    expect(document.querySelector("script[data-cs-turnstile]")).toBeNull();
  });
});
