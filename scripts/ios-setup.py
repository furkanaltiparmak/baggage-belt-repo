#!/usr/bin/env python3
"""Applies the App Store settings to the generated iOS project. Safe to run again after `npx cap add ios`.

- iPhone only, portrait only, arm64
- Home-screen name and App Tracking Transparency text in 11 languages, AdMob app id, SKAdNetwork list (Google and mediation partners)
- Google's mediation adapters as Swift packages (Unity Ads, Liftoff Monetize, Mintegral; AppLovin removed in 1.2.0)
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
MARKETING_VERSION = '1.3.0'
BUILD_NUMBER = 18

SKAN = """cstr6suwn9 4fzdc2evr5 2fnua5tdw4 ydx93a7ass p78axxw29g v72qych5uu ludvb6z3bs cp8zw746q7 3sh42y64q3 c6k4g5qg8m
s39g8k73mm wg4vff78zm 3qy4746246 f38h382jlk hs6bdukanm mlmmfzh3r3 v4nxqhlyqp wzmmz9fp6w su67r6k2v3 yclnxrl5pm t38b2kh725
7ug5zh24hu gta9lk7p23 vutu7akeur y5ghdn5j9k v9wttpbfk9 n38lu8286q 47vhws6wlr kbd757ywx3 9t245vhmpl a2p9lx4jpn 22mmun2rn5
44jx6755aq k674qkevps 4468km3ulz 2u9pt9hc89 8s468mfl3y klf5c3l5u5 ppxm28t8ap kbmxgpxpgc uw77j35x4d 578prtvx9j 4dzt52r2t5
tl55sbb4fm c3frkrj4fj e5fvkxwrpn 8c4e2ghe7u 3rd42ekr43 97r2b46745 3qcr597p9d""".split()  # Google list, updated 2026-01-30
# Mediation partners (rewarded and interstitial only): the ids that the networks' own lists add to Google's.
# Sources, 2026-12-16: AppLovin skadnetwork-ids.applovin.com/v1/skadnetworkids.json, Unity
# skan.mz.unity3d.com/v3/partner/skadnetworks.plist.json, Mintegral dev.mintegral.com/skadnetworkids.json.
# AppLovin's adapter was removed in 1.2.0; its ids stay, because the networks' lists share most of them.
SKAN_PARTNERS = """238da6jt44 24t9a8vw3c 24zw6aqk47 252b5q8x7y 275upjj5gd 294l99pt4k 32z4fx6l9h 3l6bd9hu43 424m5254lk 44n7hlldy6 488r3q3dtq
4mn522wn87 4pfyvq9l8r 4w7y6s5ca2 523jb4fst2 52fl2v3hgk 54nzkqm89y 5a6flpkh64 5l3tpt7t6e 5lm9lj6jb7 5tjdwbrq8w 6964rsfnh4
6g9af3uyq4 6p4ks3rnbw 6v7lgmsu45 6xzpu9s2p8 737z793b9f 74b6s63p6l 79pbpufp6p 7fmhfwg9en 7rz58n8ntl 84993kbrcf 89z7zv988g
8m87ys6875 8r8llnkz5a 9b89h5y424 9nlqeag3gk 9rd848q2bz 9vvzujtq5s 9yg77x724h a7xqa6mtl2 a8cz6cu7e5 av6w8kgt66 b9bk5wbcq9
bxvub5ada5 cg4yq2srnc cj5566h2ga cs644xg564 dbu4b84rxf dkc879ngq3 dzg6xy7pwj ecpz2srf59 eh6m2bh4zr ejvt5qm6ak f73kdq92p3
f7s53z58qe feyaarzu9v g28c52eehv g2y4y55b64 g6gcrrvk4p ggvn48r87g glqzh8vgby gta8lk7p23 hb56zgv37p hdw39hrw9y hjevpa356n
krvm3zuq6h lr83yxwka7 m297p6643m m5mvw97r93 m8dbw4sv7c mj797d8u6f mls7yz5dvl mp6xlyr22a mqn7fxpca7 mtkv5xtk9e n66cz3y3bx
n6fk4nfna4 n9x2a789qt nzq8sh4pbs prcb7njmu6 pwa73g5rt2 pwdxu55a5a qqp299437r qu637u8glc r45fhb6rf7 rvh3l7un93 rx5hdcabgc
s69wq72ugq u679fj5vs4 v79kvwwj4g vcra2ehyfk vhf287vqwu w9q455wk68 x44k69ngh6 x5l83yy675 x8jxxk4ff5 x8uqf25wch xga6mpmplv
xy9t38ct57 y45688jllp zmvfpc5aq8 zq492l623r 5f5u5tfb26 6yxyv74ff7 77y3x8wds4 k6y4y55b64 ns5j362hk7""".split()
# Liftoff Monetize (Vungle), from its iOS integration guide (support.vungle.com/hc/en-us/articles/360002925791):
# vungle-static-assets.s3.amazonaws.com/dashboard/admin/prod/skadnetworkids.xml (list dated 2026-02-02, read
# 2026-12-17). 155 ids; these are the ones not already above.
SKAN_LIFTOFF = """6rd35atwn8 87u5trcl3r apzhy3va96 bvpn9ufa9b cwn433xbcr f2zub97jtl fq6vru337s fz2k2k5tej ln5gz23vtd qwpu75vrh2
sczv5946wb t6d3zquu66 tmhh9296z4 z959bm4gru""".split()
# The same Liftoff list also names AdAttributionKit ids (suffix .adattributionkit); Apple reads them from
# SKAdNetworkItems too.
AAK_LIFTOFF = "thzdn4h5nc raa6f494kr 6lz2ygh3q6 m2jqnlggk3 pg7ctvrt6f 77y3x8wds4".split()

# Google's mediation adapters (Swift packages added to the App target). Each needs GoogleMobileAds >= 13.0 / 13.3,
# so the 13.11.0 that the AdMob plugin pins is kept. Versions are exact: raise them on purpose, after a test.
# The slot number fixes the adapter's object ids in project.pbxproj, so removing one never renumbers the others.
ADAPTERS = [  # (slot, repository, version, product)
    (1, 'googleads-mobile-ios-mediation-unity', '4.22.000', 'UnityAdapterTarget'),
    (2, 'googleads-mobile-ios-mediation-liftoffmonetize', '7.8.000', 'LiftoffMonetizeAdapterTarget'),
    (3, 'googleads-mobile-ios-mediation-mintegral', '8.2.000', 'MintegralAdapterTarget'),
]
# Adapters taken out: removed from the project if an older run added them. AppLovin: left out of 1.2.0 (user decision).
REMOVED_ADAPTERS = [  # (slot, repository)
    (0, 'googleads-mobile-ios-mediation-applovin'),
]

# Home-screen name and the App Tracking Transparency text, per language (same set as src/ui/locales).
STRINGS = {
    'en': ('Tug & Tag', 'This lets us show you more relevant ads. The game works exactly the same if you choose not to allow it.'),
    'tr': ('Tug & Tag', 'Bu izin, sana daha ilgili reklamlar göstermemizi sağlar. İzin vermesen de oyun aynı şekilde çalışır.'),
    'de': ('Tug & Tag', 'So können wir dir passendere Werbung zeigen. Das Spiel funktioniert genauso, wenn du es nicht erlaubst.'),
    'fr': ('Tug & Tag', "Cela nous permet de t'afficher des publicités plus pertinentes. Le jeu fonctionne de la même façon si tu refuses."),
    'es': ('Tug & Tag', 'Esto nos permite mostrarte anuncios más relevantes. El juego funciona igual si no lo permites.'),
    'pt-BR': ('Tug & Tag', 'Isso nos permite mostrar anúncios mais relevantes. O jogo funciona do mesmo jeito se você não permitir.'),
    'it': ('Tug & Tag', 'Ci permette di mostrarti pubblicità più pertinenti. Il gioco funziona allo stesso modo se non lo consenti.'),
    'ru': ('Tug & Tag', 'Это позволяет показывать более подходящую рекламу. Если не разрешить, игра будет работать так же.'),
    'ja': ('Tug & Tag', 'より関連性の高い広告を表示するために使用します。許可しなくてもゲームは同じように遊べます。'),
    'ko': ('Tug & Tag', '더 관련성 높은 광고를 보여 드리는 데 사용돼요. 허용하지 않아도 게임은 똑같이 작동해요.'),
    'zh-Hans': ('Tug & Tag', '这能让我们为你展示更相关的广告。不允许也不影响游戏。'),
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
    # Portrait only on iPhone and iPad. A portrait-only iPad app needs UIRequiresFullScreen, otherwise App Store
    # validation asks for all four orientations. The key is deprecated from iPadOS 26 (TN3192): with the iOS 27 SDK
    # the system resizes the scene anyway, so the game centres its portrait layout in any window size.
    d['UISupportedInterfaceOrientations~ipad'] = ['UIInterfaceOrientationPortrait']
    d['UIRequiresFullScreen'] = True
    d['UIStatusBarStyle'] = 'UIStatusBarStyleDarkContent'
    d['ITSAppUsesNonExemptEncryption'] = False
    d['NSUserTrackingUsageDescription'] = STRINGS['en'][1]
    d['GADApplicationIdentifier'] = GAD_APP_ID
    ids = [f'{s}.skadnetwork' for s in SKAN + SKAN_PARTNERS + SKAN_LIFTOFF] + [f'{s}.adattributionkit' for s in AAK_LIFTOFF]
    d['SKAdNetworkItems'] = [{'SKAdNetworkIdentifier': i} for i in dict.fromkeys(ids)]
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
    # iPhone and iPad (native iPad support from 1.3.0, Tug & Tag).
    s = s.replace('TARGETED_DEVICE_FAMILY = 1;', 'TARGETED_DEVICE_FAMILY = "1,2";')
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
    """Adds the app's own Swift files (local notification, install-source and other-audio plugins, their view controller) to the App target."""
    s = PBX.read_text()
    for n, name in enumerate(['BBNotifyPlugin.swift', 'MainViewController.swift', 'BBAttrPlugin.swift', 'BBAudioPlugin.swift']):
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

def adapters():
    """Adds Google's mediation adapter packages to the App target (remote Swift packages, exact versions)."""
    s = PBX.read_text()
    for n, repo in REMOVED_ADAPTERS:
        for oid in (f'B0BA64{k}000000000000{n:04X}' for k in ('00', '01', '02')):
            s = re.sub(rf'\t+{oid} /\*[^*]*\*/ = \{{\n.*?\n\t\t\}};\n', '', s, flags=re.S)  # object blocks
            s = re.sub(rf'^\t+{oid} /\*.*\n', '', s, flags=re.M)  # one-line objects and list entries
        if repo in s:
            sys.exit(f'{repo} still in project.pbxproj')
    for n, repo, version, product in ADAPTERS:
        pkg, dep, build = (f'B0BA64{k}000000000000{n:04X}' for k in ('00', '01', '02'))
        url = f'https://github.com/googleads/{repo}.git'
        if pkg in s:
            s = re.sub(rf'({pkg} /\* XCRemoteSwiftPackageReference "{repo}" \*/ = \{{.*?version = )[^;]+;', rf'\g<1>{version};', s, flags=re.S)
            continue
        s = s.replace('/* Begin PBXBuildFile section */\n', '/* Begin PBXBuildFile section */\n'
            f'\t\t{build} /* {product} in Frameworks */ = {{isa = PBXBuildFile; productRef = {dep} /* {product} */; }};\n', 1)
        s = s.replace('/* CapApp-SPM in Frameworks */,\n', f'/* CapApp-SPM in Frameworks */,\n\t\t\t\t{build} /* {product} in Frameworks */,\n', 1)
        s = s.replace('\t\t\t\t4D22ABE82AF431CB00220026 /* CapApp-SPM */,\n', f'\t\t\t\t4D22ABE82AF431CB00220026 /* CapApp-SPM */,\n\t\t\t\t{dep} /* {product} */,\n', 1)
        s = s.replace('/* XCLocalSwiftPackageReference "CapApp-SPM" */,\n', f'/* XCLocalSwiftPackageReference "CapApp-SPM" */,\n\t\t\t\t{pkg} /* XCRemoteSwiftPackageReference "{repo}" */,\n', 1)
        if '/* Begin XCRemoteSwiftPackageReference section */' not in s:
            s = s.replace('/* Begin XCSwiftPackageProductDependency section */',
                '/* Begin XCRemoteSwiftPackageReference section */\n/* End XCRemoteSwiftPackageReference section */\n\n/* Begin XCSwiftPackageProductDependency section */')
        s = s.replace('/* End XCRemoteSwiftPackageReference section */',
            f'\t\t{pkg} /* XCRemoteSwiftPackageReference "{repo}" */ = {{\n\t\t\tisa = XCRemoteSwiftPackageReference;\n'
            f'\t\t\trepositoryURL = "{url}";\n\t\t\trequirement = {{\n\t\t\t\tkind = exactVersion;\n\t\t\t\tversion = {version};\n\t\t\t}};\n\t\t}};\n'
            '/* End XCRemoteSwiftPackageReference section */')
        s = s.replace('/* End XCSwiftPackageProductDependency section */',
            f'\t\t{dep} /* {product} */ = {{\n\t\t\tisa = XCSwiftPackageProductDependency;\n\t\t\tpackage = {pkg} /* XCRemoteSwiftPackageReference "{repo}" */;\n'
            f'\t\t\tproductName = {product};\n\t\t}};\n/* End XCSwiftPackageProductDependency section */')
    # Mediation adapters are found by class name at run time: without -ObjC the linker drops them (and the
    # Unity and Mintegral SDKs) from the app, and AdMob cannot reach these networks (Google's SPM setup asks for it).
    if '"-ObjC"' not in s:
        s = s.replace('PRODUCT_BUNDLE_IDENTIFIER = com.sixfin.bagajbandi;',
            'OTHER_LDFLAGS = (\n\t\t\t\t\t"$(inherited)",\n\t\t\t\t\t"-ObjC",\n\t\t\t\t);\n\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = com.sixfin.bagajbandi;')
    PBX.write_text(s)

info_plist()
resources()
pbxproj()
pbx_languages()
swift_sources()
adapters()
print('iOS project configured')
