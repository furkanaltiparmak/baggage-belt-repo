import Foundation
import Capacitor
import AVFoundation

/// Is another app playing audio (music, a podcast)? The game then keeps its music off and plays only its
/// sound effects (src/services/audio.ts). The session category is set to ambient in MainViewController,
/// so the game mixes with that audio instead of stopping it and stays silent with the ring/silent switch on.
/// Android has the same JS name and method (AudioManager.isMusicActive).
@objc(BBAudioPlugin)
public class BBAudioPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BBAudioPlugin"
    public let jsName = "BBAudio"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "otherAudioPlaying", returnType: CAPPluginReturnPromise),
    ]

    /// {playing: true} while another app's audio is playing.
    @objc func otherAudioPlaying(_ call: CAPPluginCall) {
        call.resolve(["playing": AVAudioSession.sharedInstance().isOtherAudioPlaying])
    }
}
