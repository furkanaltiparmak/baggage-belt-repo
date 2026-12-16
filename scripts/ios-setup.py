#!/usr/bin/env python3
"""Applies the App Store settings to the generated iOS project. Safe to run again after `npx cap add ios`.

- iPhone only, portrait only, arm64
- Home-screen name and App Tracking Transparency text in 11 languages, AdMob app id, Google's SKAdNetwork list
- ITSAppUsesNonExemptEncryption = NO (the app uses only Apple's standard HTTPS)
- PrivacyInfo.xcprivacy (required-reason API: UserDefaults) and localized InfoPlist.strings
"""
import plistlib, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / 'ios/App/App'
PBX = ROOT / 'ios/App/App.xcodeproj/project.pbxproj'

# AdMob app id (AdMob → Apps → Baggage Belt → App settings).
GAD_APP_ID = 'ca-app-pub-6763922761741429~5557641407'

# Apple Developer team that signs the app (Xcode → Signing & Capabilities).
TEAM_ID = '55K6LY4F3M'
# Version shown on the App Store, and the build number: raise BUILD_NUMBER for every upload.
MARKETING_VERSION = '1.2.0'
BUILD_NUMBER = 16

SKAN = """cstr6suwn9 4fzdc2evr5 2fnua5tdw4 ydx93a7ass p78axxw29g v72qych5uu ludvb6z3bs cp8zw746q7 3sh42y64q3 c6k4g5qg8m
s39g8k73mm wg4vff78zm 3qy4746246 f38h382jlk hs6bdukanm mlmmfzh3r3 v4nxqhlyqp wzmmz9fp6w su67r6k2v3 yclnxrl5pm t38b2kh725
7ug5zh24hu gta9lk7p23 vutu7akeur y5ghdn5j9k v9wttpbfk9 n38lu8286q 47vhws6wlr kbd757ywx3 9t245vhmpl a2p9lx4jpn 22mmun2rn5
44jx6755aq k674qkevps 4468km3ulz 2u9pt9hc89 8s468mfl3y klf5c3l5u5 ppxm28t8ap kbmxgpxpgc uw77j35x4d 578prtvx9j 4dzt52r2t5
tl55sbb4fm c3frkrj4fj e5fvkxwrpn 8c4e2ghe7u 3rd42ekr43 97r2b46745 3qcr597p9d""".split()  # Google list, updated 2026-01-30

# Home-screen name and the App Tracking Transparency text, per language (same set as src/ui/locales).
STRINGS = {
    'en': ('Baggage Belt', 'This lets us show you more relevant ads. The game works exactly the same if you choose not to allow it.'),
    'tr': ('Baggage Belt', 'Bu izin, sana daha ilgili reklamlar göstermemizi sağlar. İzin vermesen de oyun aynı şekilde çalışır.'),
    'de': ('Baggage Belt', 'So können wir dir passendere Werbung zeigen. Das Spiel funktioniert genauso, wenn du es nicht erlaubst.'),
    'fr': ('Baggage Belt', "Cela nous permet de t'afficher des publicités plus pertinentes. Le jeu fonctionne de la même façon si tu refuses."),
    'es': ('Baggage Belt', 'Esto nos permite mostrarte anuncios más relevantes. El juego funciona igual si no lo permites.'),
    'pt-BR': ('Baggage Belt', 'Isso nos permite mostrar anúncios mais relevantes. O jogo funciona do mesmo jeito se você não permitir.'),
    'it': ('Baggage Belt', 'Ci permette di mostrarti pubblicità più pertinenti. Il gioco funziona allo stesso modo se non lo consenti.'),
    'ru': ('Baggage Belt', 'Это позволяет показывать более подходящую рекламу. Если не разрешить, игра будет работать так же.'),
    'ja': ('Baggage Belt', 'より関連性の高い広告を表示するために使用します。許可しなくてもゲームは同じように遊べます。'),
    'ko': ('Baggage Belt', '더 관련성 높은 광고를 보여 드리는 데 사용돼요. 허용하지 않아도 게임은 똑같이 작동해요.'),
    'zh-Hans': ('Baggage Belt', '这能让我们为你展示更相关的广告。不允许也不影响游戏。'),
}
LANGS = list(STRINGS)

PRIVACY = {
    'NSPrivacyTracking': False,
    'NSPrivacyTrackingDomains': [],
    # Anonymous gameplay statistics (src/services/analytics.ts): not linked to the player, no tracking.
    'NSPrivacyCollectedDataTypes': [
        {'NSPrivacyCollectedDataType': 'NSPrivacyCollectedDataTypeProductInteraction', 'NSPrivacyCollectedDataTypeLinked': False,
         'NSPrivacyCollectedDataTypeTracking': False, 'NSPrivacyCollectedDataTypePurposes': ['NSPrivacyCollectedDataTypePurposeAnalytics']},
        # Random player ID made by the game (save.pid): not the device's or advertising ID, no tracking.
        {'NSPrivacyCollectedDataType': 'NSPrivacyCollectedDataTypeDeviceID', 'NSPrivacyCollectedDataTypeLinked': False,
         'NSPrivacyCollectedDataTypeTracking': False, 'NSPrivacyCollectedDataTypePurposes': ['NSPrivacyCollectedDataTypePurposeAnalytics']},
        # Shop statistics: which product was tapped and whether the purchase went through.
        {'NSPrivacyCollectedDataType': 'NSPrivacyCollectedDataTypePurchaseHistory', 'NSPrivacyCollectedDataTypeLinked': False,
         'NSPrivacyCollectedDataTypeTracking': False, 'NSPrivacyCollectedDataTypePurposes': ['NSPrivacyCollectedDataTypePurposeAnalytics']},
    ],
    'NSPrivacyAccessedAPITypes': [
        {'NSPrivacyAccessedAPIType': 'NSPrivacyAccessedAPICategoryUserDefaults', 'NSPrivacyAccessedAPITypeReasons': ['CA92.1']},
    ],
}

def info_plist():
    p = APP / 'Info.plist'
    d = plistlib.loads(p.read_bytes())
    d['CFBundleDevelopmentRegion'] = 'en'
    d['CFBundleDisplayName'] = STRINGS['en'][0]
    d['CFBundleLocalizations'] = LANGS
    d['UIRequiredDeviceCapabilities'] = ['arm64']
    d['UISupportedInterfaceOrientations'] = ['UIInterfaceOrientationPortrait']
    d.pop('UISupportedInterfaceOrientations~ipad', None)
    d['UIRequiresFullScreen'] = True
    d['UIStatusBarStyle'] = 'UIStatusBarStyleDarkContent'
    d['ITSAppUsesNonExemptEncryption'] = False
    d['NSUserTrackingUsageDescription'] = STRINGS['en'][1]
    d['GADApplicationIdentifier'] = GAD_APP_ID
    d['SKAdNetworkItems'] = [{'SKAdNetworkIdentifier': f'{s}.skadnetwork'} for s in SKAN]
    p.write_bytes(plistlib.dumps(d))

def resources():
    (APP / 'PrivacyInfo.xcprivacy').write_bytes(plistlib.dumps(PRIVACY))
    for lang, (name, att) in STRINGS.items():
        d = APP / f'{lang}.lproj'
        d.mkdir(exist_ok=True)
        kv = {'CFBundleDisplayName': name, 'NSUserTrackingUsageDescription': att}
        body = ''.join(f'"{k}" = "{v}";\n' for k, v in kv.items())
        (d / 'InfoPlist.strings').write_text(body, encoding='utf-8')

def pbxproj():
    s = PBX.read_text()
    s = s.replace('TARGETED_DEVICE_FAMILY = "1,2";', 'TARGETED_DEVICE_FAMILY = 1;')
    if 'DEVELOPMENT_TEAM' not in s:
        s = s.replace('CODE_SIGN_STYLE = Automatic;', f'CODE_SIGN_STYLE = Automatic;\n\t\t\t\tDEVELOPMENT_TEAM = {TEAM_ID};')
    s = re.sub(r'MARKETING_VERSION = [^;]+;', f'MARKETING_VERSION = {MARKETING_VERSION};', s)
    s = re.sub(r'CURRENT_PROJECT_VERSION = [^;]+;', f'CURRENT_PROJECT_VERSION = {BUILD_NUMBER};', s)
    if 'PrivacyInfo.xcprivacy' in s:
        PBX.write_text(s)
        return
    ids = {k: f'B0BA6000000000000000{n:04X}' for n, k in enumerate(['priv_ref', 'priv_build', 'strings_group', 'strings_build', 'en_ref', 'tr_ref'])}
    s = s.replace('/* Begin PBXBuildFile section */\n', '/* Begin PBXBuildFile section */\n'
        f'\t\t{ids["priv_build"]} /* PrivacyInfo.xcprivacy in Resources */ = {{isa = PBXBuildFile; fileRef = {ids["priv_ref"]} /* PrivacyInfo.xcprivacy */; }};\n'
        f'\t\t{ids["strings_build"]} /* InfoPlist.strings in Resources */ = {{isa = PBXBuildFile; fileRef = {ids["strings_group"]} /* InfoPlist.strings */; }};\n')
    s = s.replace('/* Begin PBXFileReference section */\n', '/* Begin PBXFileReference section */\n'
        f'\t\t{ids["priv_ref"]} /* PrivacyInfo.xcprivacy */ = {{isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; }};\n'
        f'\t\t{ids["en_ref"]} /* en */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = en; path = en.lproj/InfoPlist.strings; sourceTree = "<group>"; }};\n'
        f'\t\t{ids["tr_ref"]} /* tr */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = tr; path = tr.lproj/InfoPlist.strings; sourceTree = "<group>"; }};\n')
    s = s.replace('/* Begin PBXVariantGroup section */\n', '/* Begin PBXVariantGroup section */\n'
        f'\t\t{ids["strings_group"]} /* InfoPlist.strings */ = {{\n\t\t\tisa = PBXVariantGroup;\n\t\t\tchildren = (\n\t\t\t\t{ids["en_ref"]} /* en */,\n\t\t\t\t{ids["tr_ref"]} /* tr */,\n\t\t\t);\n\t\t\tname = InfoPlist.strings;\n\t\t\tsourceTree = "<group>";\n\t\t}};\n')
    # App group: the one listing AppDelegate.swift
    m = re.search(r'/\* App \*/ = \{\n\t+isa = PBXGroup;\n\t+(children = \(\n)', s)
    if not m:
        sys.exit('App group not found')
    s = s[:m.end(1)] + f'\t\t\t\t{ids["priv_ref"]} /* PrivacyInfo.xcprivacy */,\n\t\t\t\t{ids["strings_group"]} /* InfoPlist.strings */,\n' + s[m.end(1):]
    s = s.replace('/* LaunchScreen.storyboard in Resources */,\n',
        f'/* LaunchScreen.storyboard in Resources */,\n\t\t\t\t{ids["priv_build"]} /* PrivacyInfo.xcprivacy in Resources */,\n\t\t\t\t{ids["strings_build"]} /* InfoPlist.strings in Resources */,\n', 1)
    s = re.sub(r'(knownRegions = \(\n\t+en,\n)', r'\1\t\t\t\ttr,\n', s, count=1)
    PBX.write_text(s)

def pbx_languages():
    """Adds any language in STRINGS that the InfoPlist.strings variant group does not list yet."""
    s = PBX.read_text()
    group = re.search(r'(/\* InfoPlist.strings \*/ = \{\n\t+isa = PBXVariantGroup;\n\t+children = \(\n)', s)
    if not group:
        sys.exit('InfoPlist.strings group not found')
    for n, lang in enumerate(LANGS):
        if f'path = {lang}.lproj/InfoPlist.strings;' in s or f'path = "{lang}.lproj/InfoPlist.strings";' in s:
            continue
        ref = f'B0BA6100000000000000{n:04X}'
        s = s.replace('/* Begin PBXFileReference section */\n', '/* Begin PBXFileReference section */\n'
            f'\t\t{ref} /* {lang} */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = "{lang}"; path = "{lang}.lproj/InfoPlist.strings"; sourceTree = "<group>"; }};\n', 1)
        group = re.search(r'(/\* InfoPlist.strings \*/ = \{\n\t+isa = PBXVariantGroup;\n\t+children = \(\n)', s)
        s = s[:group.end(1)] + f'\t\t\t\t{ref} /* {lang} */,\n' + s[group.end(1):]
    regions = re.search(r'knownRegions = \(\n(.*?\n)\t*\);', s, re.S)
    have = {x.strip().strip(',').strip('"') for x in regions.group(1).split('\n') if x.strip()}
    add = ''.join(f'\t\t\t\t"{l}",\n' for l in LANGS if l not in have)
    s = s[:regions.end(1)] + add + s[regions.end(1):]
    PBX.write_text(s)

def swift_sources():
    """Adds the app's own Swift files (local notification and install-source plugins, their view controller) to the App target."""
    s = PBX.read_text()
    for n, name in enumerate(['BBNotifyPlugin.swift', 'MainViewController.swift', 'BBAttrPlugin.swift']):
        if f'path = {name};' in s:
            continue
        ref, build = f'B0BA6200000000000000{n:04X}', f'B0BA6300000000000000{n:04X}'
        s = s.replace('/* Begin PBXBuildFile section */\n', '/* Begin PBXBuildFile section */\n'
            f'\t\t{build} /* {name} in Sources */ = {{isa = PBXBuildFile; fileRef = {ref} /* {name} */; }};\n', 1)
        s = s.replace('/* Begin PBXFileReference section */\n', '/* Begin PBXFileReference section */\n'
            f'\t\t{ref} /* {name} */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = {name}; sourceTree = "<group>"; }};\n', 1)
        s = s.replace('/* AppDelegate.swift */,\n', f'/* AppDelegate.swift */,\n\t\t\t\t{ref} /* {name} */,\n', 1)
        s = s.replace('/* AppDelegate.swift in Sources */,\n', f'/* AppDelegate.swift in Sources */,\n\t\t\t\t{build} /* {name} in Sources */,\n', 1)
    PBX.write_text(s)
    # The scene delegate makes the web view controller itself: it must be ours, or the plugin is never registered.
    sd = APP / 'SceneDelegate.swift'
    if sd.exists():
        sd.write_text(sd.read_text().replace('rootViewController = CAPBridgeViewController()', 'rootViewController = MainViewController()'))
    sb = APP / 'Base.lproj/Main.storyboard'
    sb.write_text(sb.read_text().replace('customClass="CAPBridgeViewController" customModule="Capacitor"', 'customClass="MainViewController" customModule="App" customModuleProvider="target"'))

info_plist()
resources()
pbxproj()
pbx_languages()
swift_sources()
print('iOS project configured')
