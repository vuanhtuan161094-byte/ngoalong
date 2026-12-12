# V7.4 exact asset import staging

Upload both byte-exact ZIP parts into this directory in one commit on feature/ngoalong-v1-complete only. The V74 exact binary import workflow checks each part and the original archive hash, then runs the existing guarded importer. It preserves the 255 non-target heroes and all original masters; all provisional review flags remain. The workflow only stages hero art manifests and the new V74 source and runtime files. No gameplay or Save changes, no merge. A successful import does not establish visual acceptance. GitHub Actions token pushes do not trigger other push workflows; run exact-HEAD regression separately after import.

Parts: part01 16,777,216 bytes; part02 12,095,544 bytes.
