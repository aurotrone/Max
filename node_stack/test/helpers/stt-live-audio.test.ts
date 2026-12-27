import {
  expectMaxLiveTranscriptMarker,
  normalizeTranscriptForMatch,
  MAX_LIVE_TRANSCRIPT_MARKER_RE,
} from "max/plugin-sdk/provider-test-contracts";
import { describe, expect, it } from "vitest";

describe("normalizeTranscriptForMatch", () => {
  it("normalizes punctuation and common Max live transcription variants", () => {
    expect(normalizeTranscriptForMatch("Open-Auro integration OK")).toBe("maxintegrationok");
    expect(normalizeTranscriptForMatch("Testing OpenFlaw realtime transcription")).toMatch(
      /open(?:auro|flaw)/,
    );
    expect(normalizeTranscriptForMatch("OpenCore xAI realtime transcription")).toMatch(
      MAX_LIVE_TRANSCRIPT_MARKER_RE,
    );
    expect(normalizeTranscriptForMatch("OpenCL xAI realtime transcription")).toMatch(
      MAX_LIVE_TRANSCRIPT_MARKER_RE,
    );
    expectMaxLiveTranscriptMarker("OpenClar integration OK");
  });
});
