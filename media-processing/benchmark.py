import json
import statistics
from time import perf_counter
from PIL import Image
from media_processing import processor

def main():
    sample = processor.config.MEDIA_ROOT / "benchmark_sample.png"
    Image.new("RGB", (1920, 1080), (40, 120, 180)).save(sample)
    timings = []
    for _ in range(20):
        start = perf_counter()
        processor.inspect_media(sample.name)
        timings.append((perf_counter() - start) * 1000)
    result = {
        "benchmark": "media_metadata_inspection",
        "iterations": len(timings),
        "mean_ms": round(statistics.mean(timings), 3),
        "median_ms": round(statistics.median(timings), 3),
        "min_ms": round(min(timings), 3),
        "max_ms": round(max(timings), 3),
        "asset": sample.name,
        "note": "Synthetic local image benchmark, not a production throughput claim."
    }
    with open("benchmark-results.json", "w", encoding="utf-8") as stream:
        json.dump(result, stream, indent=2)
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
