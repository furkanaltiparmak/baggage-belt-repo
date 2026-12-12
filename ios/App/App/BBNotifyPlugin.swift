import Foundation
import Capacitor
import UserNotifications

/// Local notifications for the daily gift and the "we miss you" reminders (src/services/notify.ts).
/// Part of the app itself, so the game needs no extra package. Only notifications this plugin made
/// (ids starting with "bb-") are ever touched.
@objc(BBNotifyPlugin)
public class BBNotifyPlugin: CAPPlugin, CAPBridgedPlugin, NotificationHandlerProtocol {
    public let identifier = "BBNotifyPlugin"
    public let jsName = "BBNotify"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "schedule", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelAll", returnType: CAPPluginReturnPromise),
    ]
    private let prefix = "bb-"
    private let center = UNUserNotificationCenter.current()

    override public func load() {
        bridge?.notificationRouter.localNotificationHandler = self
    }

    /// "granted", "denied" or "prompt" (never asked).
    @objc func status(_ call: CAPPluginCall) {
        center.getNotificationSettings { s in
            let v: String
            switch s.authorizationStatus {
            case .authorized, .provisional, .ephemeral: v = "granted"
            case .denied: v = "denied"
            default: v = "prompt"
            }
            call.resolve(["display": v])
        }
    }

    @objc func request(_ call: CAPPluginCall) {
        center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            call.resolve(["granted": granted])
        }
    }

    /// Replaces every notification of ours with these: [{id, at (ms since epoch), body, kind}].
    @objc func schedule(_ call: CAPPluginCall) {
        let items = call.getArray("items", JSObject.self) ?? []
        removeOurs {
            var requests: [UNNotificationRequest] = []
            for item in items.prefix(30) {
                guard let id = item["id"] as? String, let body = item["body"] as? String, let at = item["at"] as? Double else { continue }
                let date = Date(timeIntervalSince1970: at / 1000)
                if date <= Date() { continue }
                let content = UNMutableNotificationContent()
                content.body = body
                content.sound = .default
                content.userInfo = ["bbKind": (item["kind"] as? String) ?? ""]
                let comps = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: date)
                let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
                requests.append(UNNotificationRequest(identifier: self.prefix + id, content: content, trigger: trigger))
            }
            let group = DispatchGroup()
            for r in requests {
                group.enter()
                self.center.add(r) { _ in group.leave() }
            }
            group.notify(queue: .main) { call.resolve(["count": requests.count]) }
        }
    }

    @objc func cancelAll(_ call: CAPPluginCall) {
        removeOurs { call.resolve() }
    }

    private func removeOurs(_ done: @escaping () -> Void) {
        center.getPendingNotificationRequests { reqs in
            let ids = reqs.map(\.identifier).filter { $0.hasPrefix(self.prefix) }
            self.center.removePendingNotificationRequests(withIdentifiers: ids)
            done()
        }
    }

    // MARK: NotificationHandlerProtocol

    public func willPresent(notification: UNNotification) -> UNNotificationPresentationOptions {
        // The game is open: no banner needed.
        return []
    }

    public func didReceive(response: UNNotificationResponse) {
        let kind = response.notification.request.content.userInfo["bbKind"] as? String ?? ""
        notifyListeners("opened", data: ["kind": kind], retainUntilConsumed: true)
    }
}
