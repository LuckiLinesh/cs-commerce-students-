// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/notes/[fileId]/route";

const FILE_ID = "c11-accountancy-bank-reconciliation-statement-notes";
const UNAVAILABLE_MESSAGE =
  "This download is temporarily unavailable. The file host did not return the file just now. Please try again later.";

function callRoute(id: string, url = `http://localhost/api/notes/${id}`) {
  return GET(new NextRequest(url), { params: Promise.resolve({ fileId: id }) });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("notes download route when the file host cannot deliver", () => {
  it.each([402, 403, 429, 500, 503])("returns 503 with the clear message on upstream %i", async (status) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("blocked", { status }));
    vi.stubGlobal("fetch", fetchMock);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await callRoute(FILE_ID);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(503);
    expect(await res.text()).toBe(UNAVAILABLE_MESSAGE);
    expect(res.headers.get("retry-after")).toBe("300");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-type")).toContain("text/plain");
    errorSpy.mockRestore();
  });

  it("returns 503 when the upstream request itself fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network down")));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await callRoute(FILE_ID);

    expect(res.status).toBe(503);
    expect(await res.text()).toBe(UNAVAILABLE_MESSAGE);
    errorSpy.mockRestore();
  });

  it("returns a real 404 for an unknown file without calling the file host", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await callRoute("no-such-file");

    expect(res.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
