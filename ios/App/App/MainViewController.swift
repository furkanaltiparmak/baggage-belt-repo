import UIKit
import Capacitor

/// The game's web view. Registers the plugins that live in the app itself (BBNotifyPlugin).
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(BBNotifyPlugin())
    }
}
