#!/usr/bin/env python3
"""Install only the pinned public files from Claude's transfer ZIP. Never extract other members."""
import hashlib, json, pathlib, sys, zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
SPECS=json.loads("{\"ort/ort.wasm.min.js\":[53796,\"b8a78c408c40da65fdc8ba0846f7b2948e92a4c6d6b23cc8e4165e428ad95443\"],\"ort/ort-wasm-simd-threaded.mjs\":[24738,\"30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3\"],\"ort/ort-wasm-simd-threaded.wasm\":[14848852,\"4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d\"],\"models/ppocrv6-small/det.onnx\":[9880512,\"d73e0058b7a8086bbd57f3d10b8bcd4ff95363f67e06e2762b5e814fe9c9410e\"],\"models/ppocrv6-small/rec.onnx\":[21159378,\"5435fd747c9e0efe15a96d0b378d5bd157e9492ed8fd80edf08f30d02fa24634\"],\"models/ppocrv6-small/dict.json\":[131078,\"d8a5fa55a186d9d49846da3297a5b5cef4f49791d7bc0624d82ef984b22ea5bf\"]}")
LICENSES=json.loads("{\"PaddleOCR-LICENSE.txt\":\"3840c5c0c61c294264d2dd77b8777be6ddd90121ef4e0e64abcd22edea581d6e\",\"arcships-LICENSE.txt\":\"cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30\",\"arcships-MODEL-NOTICE.md\":\"381c555aebec730789e4f7a60583024ba7d7c026a5a223ac938c91767e4e91ff\",\"arcships-NOTICE.txt\":\"24cb7b29285527efc05b8b85c3086fa589e06078dc3ad0075fb51546aa85f547\",\"onnxruntime-LICENSE.txt\":\"2f07c72751aed99790b8a4869cf2311df85a860b22ded05fa22803587a48922c\",\"onnxruntime-ThirdPartyNotices.txt\":\"143764b952fdb1a7c69ce653bfba74a7744d6a8a573bfb73e235fba356c83de3\"}")
if len(sys.argv)!=2:
    raise SystemExit("Usage: python3 scripts/install-ppocr-assets.py /path/ppocrv6-small-assets.zip")
prefix="ppocrv6-small-assets/vendor/"
with zipfile.ZipFile(sys.argv[1]) as z:
    verified={}
    for name,(size,sha) in SPECS.items():
        path=prefix+name
        if z.getinfo(path).file_size!=size:
            raise SystemExit("Unexpected size: "+name)
        b=z.read(path)
        if hashlib.sha256(b).hexdigest()!=sha:
            raise SystemExit("SHA-256 mismatch: "+name)
        verified[name]=b
    for name,sha in LICENSES.items():
        path=prefix+"licenses/"+name
        if z.getinfo(path).file_size>1_000_000:
            raise SystemExit("Unexpected license size: "+name)
        b=z.read(path)
        if hashlib.sha256(b).hexdigest()!=sha:
            raise SystemExit("SHA-256 mismatch: "+name)
        verified["licenses/"+name]=b
# Write only after every input passed verification.
for name,b in verified.items():
    path=ROOT/"vendor"/"ppocr"/"assets"/name
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(b)
print(f"Verified and installed {len(SPECS)} assets + {len(LICENSES)} license/notice files.")
