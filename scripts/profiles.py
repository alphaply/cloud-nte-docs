"""Cross-check the final bytes with the assistant's local, read-only checkout."""
import argparse
import json
import sys
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('repo', type=Path)
parser.add_argument('site', type=Path)
parser.add_argument('--legacy-nas', action='store_true', help='Require the four-file manifest supported by v0.1.5.9')
args = parser.parse_args()
site = args.site
sys.path.insert(0, str(args.repo.resolve() / 'src'))
from cloud_nte.core.catalog_schema import (
    CodesCatalog, ProfilesV2Pack, RemoteManifest,
    SynergiesCatalog, to_combat_profile,
)
from cloud_nte.planning.combat_profiles import ProfilePack, RoleTuning, builtin_profiles

# The v0.1.5.8 client predates the independent updater manifest.
if (args.repo / 'src/cloud_nte/updater/mirrors.py').is_file():
    from cloud_nte.updater.mirrors import _parse_mirrors_doc

    mirrors = json.loads((site / 'downloads/updater/mirrors.json').read_bytes())
    assert mirrors['mirrors'] and _parse_mirrors_doc(mirrors) == mirrors['mirrors']
    print('mirrors.json', *mirrors['mirrors'], 'OK')
else:
    assert args.legacy_nas, 'Missing updater mirror parser'
    print('No updater mirror parser in this legacy client')
manifest = RemoteManifest.model_validate_json((site / 'downloads/manifest.json').read_bytes())
print('manifest.json', manifest.version, 'minimum', manifest.min_app_version)
models = {
    'profiles_v2': (ProfilesV2Pack, 'profiles'),
    'synergies': (SynergiesCatalog, 'reactions'),
    'codes': (CodesCatalog, 'codes'),
}
if args.legacy_nas:
    assert set(manifest.files) == set(models) | {'strategies_legacy'}
else:
    from cloud_nte.core.catalog_schema import NoticesCatalog, PresetsCatalog
    models.update(presets=(PresetsCatalog, 'presets'), notices=(NoticesCatalog, 'notices'))
builtin = builtin_profiles()
base = {p.character: p for p in builtin.profiles}
for key, entry in manifest.files.items():
    raw = (site / entry.path).read_bytes()
    entry.verify_bytes(raw)
    if key == 'strategies_legacy':
        # Schema 1 has no RemoteDocument model. Check its envelope and revalidate every patch.
        legacy = json.loads(raw)
        assert set(legacy) == {'schema', 'builtin', 'teams'} and type(legacy['schema']) is int and legacy['schema'] == 1
        assert legacy['builtin'] == builtin.version and len(legacy['teams']) == entry.count
        for team in legacy['teams']:
            assert set(team) == {'id', 'name', 'intro', 'changes'}
            for name, patch in team['changes'].items():
                assert name in base and set(patch) <= set(RoleTuning.model_fields) - {'mechanics'}
                RoleTuning.model_validate(patch, strict=True)
            ProfilePack.model_validate({'profiles': [{**p.model_dump(), **team['changes'].get(p.character, {})} for p in builtin.profiles]})
    else:
        model, field = models[key]
        data = model.model_validate_json(raw)
        assert data.version == manifest.version and data.updated_at == entry.updated_at
        assert len(getattr(data, field)) == entry.count
        if key == 'profiles_v2':
            for p in data.profiles:
                assert (site / p.guide_path).is_file()
                for variant in p.role_variants:
                    to_combat_profile(p, variant)
                if p.character in base:
                    variant = 'as_sub_dps' if base[p.character].role == 'sub_dps' and p.role != 'sub_dps' else None
                    assert p.verified == 'live' and to_combat_profile(p, variant) == base[p.character], p.character
    print(entry.path, entry.count, entry.bytes, entry.sha256, 'OK')
for key in sorted(models.keys() - manifest.files.keys()):
    # Old NAS clients must not see new manifest keys, but these bytes must
    # already pass validation in the new client before the switch is enabled.
    raw = (site / 'downloads' / f'{key}.json').read_bytes()
    model, field = models[key]
    data = model.model_validate_json(raw)
    assert data.version == manifest.version and data.updated_at == manifest.updated_at
    print(key, len(getattr(data, field)), len(raw), 'unlisted OK')
examples = json.load(sys.stdin)
for example in examples:
    ProfilePack.model_validate(example['pack'], strict=True)
print(len(examples), 'simulator exports verified by ProfilePack')

if (args.repo / 'src/cloud_nte/planning/combat_kits.py').is_file():
    from cloud_nte.planning.auto_rotation import AutoTeamScheduler
    from cloud_nte.planning.combat_kits import CombatKit

    raw_kits = json.loads((site / 'downloads/combat-kits.json').read_bytes())
    extended = json.loads((site / 'downloads/kits/profiles-v2.json').read_bytes())
    assert extended['baseline'] == '0+1' and extended['version'] == manifest.version
    by_name = {k['character']: k for k in raw_kits}
    assert len(raw_kits) == len(extended['profiles']) == manifest.files['profiles_v2'].count
    for profile in extended['profiles']:
        name = profile['character']
        assert profile['combat_kit'] == by_name[name]
        original = base[name].model_dump() if name in base else {}
        kit = CombatKit.model_validate({**original, **by_name[name]})
        assert kit.element == profile['element'] and kit.role == profile['role']
        assert set(kit.skill_order) <= set(profile['skill_order'])
    print(len(raw_kits), '0+1 kits verified by CombatKit')
    synced = ProfilesV2Pack.model_validate_json((site / 'downloads/profiles-v2.json').read_bytes())
    rules = SynergiesCatalog.model_validate_json((site / 'downloads/synergies.json').read_bytes())
    for example in examples:
        names = example['names']
        plan = AutoTeamScheduler.plan_team(
            names, v2_profiles=synced, synergies=rules, preferred_main_dps=example.get('primary')
        )
        assert all(p.source == 'remote' for p in plan.slot_plans)
        expected = [p['character'] for p in example['pack']['profiles']]
        assert [names[slot - 1] for slot in plan.opening_order] == expected, names
        assert plan.active_reactions == example['reactions'], names
    unknown = AutoTeamScheduler.plan_team(['未建档角色'], v2_profiles=synced, synergies=rules)
    assert unknown.slot_plans[0].source == 'generic'
    print(len(examples), 'opening orders, reactions and generic fallback verified by AutoTeamScheduler')
