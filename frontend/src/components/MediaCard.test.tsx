import { describe, expect, it, vi, afterEach } from "vitest";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import MediaCard from "./MediaCard";
import { catalog } from "@/lib/catalog";

afterEach(() => cleanup());

describe("MediaCard", () => {
  it("renders the media title and metadata", () => {
    render(
      <MediaCard
        item={catalog[0]}
        onPlay={vi.fn()}
        onDetails={vi.fn()}
      />
    );
    expect(screen.getByText("Beyond the Horizon")).toBeInTheDocument();
    expect(screen.getByText(/Adventure/)).toBeInTheDocument();
  });

  it("opens details when the poster is selected", () => {
    const onDetails = vi.fn();
    render(
      <MediaCard
        item={catalog[0]}
        onPlay={vi.fn()}
        onDetails={onDetails}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /View details for Beyond the Horizon/i }));
    expect(onDetails).toHaveBeenCalledWith(catalog[0]);
  });

  it("starts playback when Watch now is selected", () => {
    const onPlay = vi.fn();
    render(
      <MediaCard
        item={catalog[0]}
        onPlay={onPlay}
        onDetails={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Watch now/i }));
    expect(onPlay).toHaveBeenCalledWith(catalog[0]);
  });

  it("exposes a playlist action when the callback is provided", () => {
    render(
      <MediaCard
        item={catalog[0]}
        onPlay={vi.fn()}
        onDetails={vi.fn()}
        onPlaylistToggle={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /Add Beyond the Horizon to playlist/i })).toBeInTheDocument();
  });
});
