"""Check Gluon's compiled transform on synthetic or published macOS Steam UI modules."""
import argparse
import hashlib
import io
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from gluon import vdf

GATECHECK = ROOT / 'build/notproton/out/gatecheck'
CDN = 'https://client-update.akamai.steamstatic.com/'
CHANNELS = {'stable': 'steam_client_osx', 'beta': 'steam_client_publicbeta_osx'}
PROBE = b'#AppProperties_Compat_SelectTool'
# Gluon's popup focus script replaces and calls these by name.
POPUP_FOCUS = (b'window.FocusedAppWindowStore=', b'window.NotificationStore=', b'window.appDetailsStore=',
               b'GetFocusedAppID(){', b'GetFocusedOverlayAppID(){', b'GetFocusedOverlayPID(){',
               b'GetAppsWithOverlayRunning(){', b'RequestAppDetails(',
               b'SteamClient.System.UI.RegisterForFocusChangeEvents(')


def fetch(name, limit):
    data = subprocess.check_output(['curl', '--fail', '--silent', '--show-error',
                                    '--max-time', '60', '--retry', '2', '--max-filesize',
                                    str(limit), CDN + name])
    if len(data) > limit:
        raise ValueError('Oversize Steam download')
    return data


def published_module(channel):
    manifest = vdf.loads(fetch(CHANNELS[channel], 1024 * 1024).decode())['osx']
    package = manifest['steamui_websrc_all']
    if not re.fullmatch(r'steamui_websrc_all\.zip\.[0-9a-f]{40}', package['file']):
        raise ValueError('Unexpected Steam UI archive name')
    data = fetch(package['file'], 100 * 1024 * 1024)
    if len(data) != int(package['size']) or hashlib.sha256(data).hexdigest() != package['sha2']:
        raise ValueError('Steam UI archive does not match its manifest')
    # Never unpack paths, execute downloaded JS or include it in CI artifacts.
    candidate = None
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        for entry in archive.infolist():
            if not re.fullmatch(r'steamui/[^/]+\.js', entry.filename):
                continue
            if entry.file_size > 32 * 1024 * 1024:
                raise ValueError('Steam UI module exceeds the runtime limit')
            module = archive.read(entry)
            if PROBE in module:
                if candidate is not None:
                    raise ValueError('Multiple compatibility modules found')
                candidate = module
    if candidate is None:
        raise ValueError('Steam compatibility module missing')
    print(f"{channel} Steam {manifest['version']} · UI module SHA-256 {hashlib.sha256(candidate).hexdigest()}", flush=True)
    return candidate


def transform(source, directory, *, reject=False):
    original, patched = directory / 'input.js', directory / 'patched.js'
    original.write_bytes(source)
    result = subprocess.run([GATECHECK, '--module', original, patched], timeout=30)
    if reject:
        if result.returncode != 2:
            raise ValueError('Drifted or ambiguous compatibility page was not rejected')
        return
    result.check_returncode()
    output = patched.read_bytes()
    for marker, expected in [(b'globalThis.__GLUON_SETTINGS__.render(', 1),
                             (b'globalThis.__GLUON_SETTINGS__.specifyVerified=', 1),
                             (b'globalThis.__GLUON_SETTINGS__.launchQuery=', 1),
                             (b'globalThis.__GLUON_SETTINGS__.overlayFocus=', 1),
                             (b'playBarDetail?.(this)', 1), (b'case"notprotonWindows":', 1),
                             (b'npStore.SelectCollectionsAppFilterOption("notprotonWindows"', 1),
                             (b'.macOnlyLabel(', 1), (b'[`*.app`,`*.exe`]', 1)]:
        if output.count(marker) != expected:
            raise ValueError(f'Wrong number of replacements for {marker!r}')
    return patched


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--channel', choices=CHANNELS)
    args = parser.parse_args()
    if os.environ.get('GITHUB_ACTIONS') != 'true':
        sys.exit('Run the Steam Play workflow in GitHub Actions')
    with tempfile.TemporaryDirectory() as tmp:
        directory = Path(tmp)
        if args.channel:
            # Only parse the module. The browser imports referenced by it are never loaded.
            source = published_module(args.channel)
            missing = [name.decode() for name in POPUP_FOCUS if name not in source]
            if missing:
                sys.exit('Steam changed how popups follow the focused game: ' + ', '.join(missing))
            patched = transform(source, directory)
            syntax = subprocess.run(['node', '--input-type=module', '--check'], input=patched.read_bytes(),
                                    stderr=subprocess.PIPE, timeout=30)
            if syntax.returncode:
                sys.exit('Patched Steam UI module did not parse')
            print('Published UI transform and syntax checks passed')
        else:
            fixture = (ROOT / 'steamplay/steam-ui-fixture.js').read_bytes()
            patched = transform(fixture, directory)
            subprocess.run(['node', '-e', 'global.window=global;require(process.argv[1])', patched],
                           check=True, timeout=15)
            transform(fixture + fixture, directory, reject=True)
            transform(fixture.replace(b'#Settings_Page_Compatibility', b'#Changed'), directory, reject=True)
            transform(fixture + b'"' + PROBE + b'"', directory, reject=True)


if __name__ == '__main__':
    main()
