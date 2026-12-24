"""Optional, quota-consuming agy test using a synthetic brief only."""
import json
import math
import shutil
import subprocess
import sys
import tempfile

MODEL = "gemini-4-neon-high"
BRIEF = (
    "Use only these synthetic numbers. Do not use tools, files or external sources. "
    "Three junctions on the same street have absolute offsets 2, 3 and 20 metres. "
    "Return only a JSON object with numeric median_m and rms_m rounded to two decimals, "
    "and limitation as one short sentence about spatial coverage."
)


def main():
    exe = shutil.which("agy")
    if not exe:
        sys.exit("Install agy or check PATH before running this optional probe")
    with tempfile.TemporaryDirectory(prefix="atlas-synthetic-") as tmp:
        result = subprocess.run(
            [exe, "--no-server", "--sandbox", "--mode", "plan", "--model", MODEL,
             "--output-format", "json", "--print-timeout", "120s", "--print", BRIEF],
            cwd=tmp, encoding="utf8", capture_output=True, timeout=150)
    if result.returncode:
        sys.exit(f"agy failed with exit {result.returncode}. Check agy models, sign-in and quota.")
    envelope = json.loads(result.stdout)
    if envelope.get("status") != "SUCCESS":
        sys.exit("agy did not return SUCCESS")
    answer = json.loads(envelope["response"].strip().removeprefix("```json").removesuffix("```"))
    if (answer["median_m"] != 3 or abs(answer["rms_m"] - math.sqrt(413/3)) > .005
            or not answer["limitation"].strip()):
        sys.exit("Gemini response failed independent local checks")
    print(MODEL, "passed", answer)


if __name__ == "__main__":
    main()
