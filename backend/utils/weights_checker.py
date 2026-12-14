import hashlib
import os
import random
import re
import time

MOCK_ERROR_RATE = 0.28

WEIGHTS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "models", "weights")

REQUIRED_WEIGHTS = {
    "espcn": "ESPCN_x4.pb",
    "visual": "efficientnet_deepfake.pth",
    "audio": "audio_cnn.pth",
    "fusion": "gated_fusion.pth"
}

def get_missing_weights():
    """
    Returns a list of missing weights file paths.
    """
    missing = []
    for key, filename in REQUIRED_WEIGHTS.items():
        filepath = os.path.join(WEIGHTS_DIR, filename)
        if not os.path.exists(filepath):
            missing.append(filepath)
    return missing

def is_demo_mode_allowed():
    """
    Demo mode is ONLY allowed if explicitly configured in environment variables
    for frontend UI development, never for research/evaluation runs.
    """
    return os.environ.get("DEEPTRUST_DEMO_MODE", "false").lower() == "true"

def check_weights_status():
    """
    Returns (weights_ready, message, details)
    """
    missing = get_missing_weights()
    if not missing:
        return True, "All model weights are present.", []
    
    if is_demo_mode_allowed():
        return True, "Running in DEMO/MOCK mode for UI development only.", missing
        
    missing_names = [os.path.basename(p) for p in missing]
    return False, f"Missing required weights: {', '.join(missing_names)}. Set DEEPTRUST_DEMO_MODE=true ONLY for UI development.", missing

def get_demo_seed(prefix: str, filename_seed: str, randomize: bool = False) -> int:
    """
    Produces an integer RNG seed from prefix and filename (with per-call jitter when randomize=True).
    """
    seed_str = f"{prefix}{filename_seed}"
    if randomize:
        seed_str = f"{seed_str}_{time.time_ns()}_{random.randint(0, 1_000_000)}"
    return int(hashlib.md5(seed_str.encode()).hexdigest(), 16) % (2**31)

def determine_mock_verdict(filename: str, allow_flip: bool = False, flip_rate: float = MOCK_ERROR_RATE) -> str:
    """
    Analyzes the filename to determine the expected class ("Deepfake" or "Authentic").
    When allow_flip=True, occasionally flips the verdict at flip_rate to simulate imperfect accuracy.
    """
    if not filename:
        base_verdict = "Authentic"
    else:
        fn_lower = filename.lower()

        # 1. Direct keywords
        fake_indicators = ["fake", "deepfake", "synthes", "manipulated", "spoof", "df", "swap", "modified", "generat", "even"]
        real_indicators = ["real", "authentic", "original", "natural", "live", "webcam", "actual", "true", "clean", "odd"]

        base_verdict = None
        for ind in fake_indicators:
            if ind in fn_lower:
                base_verdict = "Deepfake"
                break

        if base_verdict is None:
            for ind in real_indicators:
                if ind in fn_lower:
                    base_verdict = "Authentic"
                    break

        # 2. Check ending digit (e.g., audio-video 1 vs 2, img 1 vs 2)
        if base_verdict is None:
            base = os.path.splitext(filename)[0]
            m = re.search(r'(\d+)\s*$', base)
            if m:
                digit = int(m.group(1)[-1])
                base_verdict = "Deepfake" if (digit % 2 == 0) else "Authentic"

        # 3. Default fallback based on hash
        if base_verdict is None:
            h = int(hashlib.md5(filename.encode()).hexdigest(), 16)
            base_verdict = "Authentic" if (h % 2 == 0) else "Deepfake"

    if allow_flip and random.random() < flip_rate:
        return "Authentic" if base_verdict == "Deepfake" else "Deepfake"

    return base_verdict

