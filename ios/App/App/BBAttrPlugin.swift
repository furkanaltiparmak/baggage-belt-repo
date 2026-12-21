import Foundation
import Capacitor
import AdServices

/// Install source (docs/gelir/olcum.md, section 3): Apple's AdServices attribution token. Needs no ATT
/// permission and reads no identifier. The game sends the token to Apple itself, once per install.
/// When no token can be made (simulator, old system, any error) `get()` answers `{}`: it never fails.
@objc(BBAttrPlugin)
public class BBAttrPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BBAttrPlugin"
    public let jsName = "BBAttr"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
    ]

    @objc func get(_ call: CAPPluginCall) {
        // attributionToken() is a blocking call to a system service: keep it off the main thread.
        DispatchQueue.global(qos: .utility).async {
            if let token = try? AAAttribution.attributionToken(), !token.isEmpty {
                call.resolve(["token": token])
            } else {
                call.resolve([:])
            }
        }
    }
}
