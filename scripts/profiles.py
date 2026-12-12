"""Read only approved files from the pinned public Git revision."""
import argparse
import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
release = json.loads((root / 'data/release.json').read_text(encoding='utf-8'))
parser = argparse.ArgumentParser()
parser.add_argument('repo', type=Path, nargs='?', default=root.parent / 'cloud-nte-script')
parser.add_argument('--write', action='store_true')
parser.add_argument('--candidates', action='store_true')
args = parser.parse_args()

def git(*cmd):
    return subprocess.check_output(['git', '-C', str(args.repo), *cmd])

sha = release['sha']
if git('rev-parse', sha + '^{commit}').decode().strip() != sha:
    raise SystemExit('Unexpected source commit')
if not args.write and git('rev-parse', 'HEAD').decode().strip() != sha:
    # Later local checkouts are fine if the release tag still resolves to this revision.
    if git('rev-parse', release['version'] + '^{commit}').decode().strip() != sha:
        raise SystemExit('Release tag has moved')
path = 'src/cloud_nte/game/assets/combat-profiles.json'
if git('show', sha + ':compose.yaml') != (root / 'docs/public/downloads/compose.yaml').read_bytes().replace(b'\r\n', b'\n'):
    raise SystemExit('The public compose download differs from the release file')
raw = git('show', sha + ':' + path)
if len(raw) > 128 * 1024:
    raise SystemExit('Oversized profile pack')
with tempfile.TemporaryDirectory() as tmp:
    for name in ('core/schemas.py', 'planning/combat_profiles.py'):
        dst = Path(tmp) / 'cloud_nte' / name
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(git('show', sha + ':src/cloud_nte/' + name))
        (dst.parent / '__init__.py').touch()
    (Path(tmp) / 'cloud_nte' / '__init__.py').touch()
    sys.path.insert(0, tmp)
    from cloud_nte.planning.combat_profiles import ProfilePack
    pack = ProfilePack.model_validate_json(raw).model_dump(mode='json')
    if args.candidates:
        teams = json.loads(sys.stdin.buffer.read())
        for team in teams:
            validated = ProfilePack.model_validate(team).model_dump(mode='json')
            if validated != team:
                raise SystemExit('The assistant changes fields in this team')
        print(len(teams), 'team templates verified by ProfilePack')
snapshot = {'source': path, 'sha256': hashlib.sha256(raw).hexdigest(), **pack}
dst = root / 'data/profiles.json'
if args.write:
    dst.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2)+'\n', encoding='utf-8', newline='\n')
elif snapshot != json.loads(dst.read_text(encoding='utf-8')):
    raise SystemExit('Profile snapshot mismatch. Review and re-run with --write.')
print(release['version'], pack['version'], len(pack['profiles']), 'profiles verified')
