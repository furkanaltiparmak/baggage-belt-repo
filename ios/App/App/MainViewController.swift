import UIKit
import Capacitor
import AVFoundation

/// The game's web view. Registers the plugins that live in the app itself (BBNotifyPlugin, BBAttrPlugin,
/// BBAudioPlugin) and sets the audio session to ambient before the web view makes any sound: the game mixes
/// with music from other apps instead of stopping it, and stays silent while the ring/silent switch is on.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        try? AVAudioSession.sharedInstance().setCategory(.ambient)
        bridge?.registerPluginInstance(BBNotifyPlugin())
        bridge?.registerPluginInstance(BBAttrPlugin())
        bridge?.registerPluginInstance(BBAudioPlugin())
    }
}
