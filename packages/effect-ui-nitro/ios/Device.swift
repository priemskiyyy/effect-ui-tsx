internal import AudioToolbox
internal import Foundation
internal import NitroModules
internal import UIKit

// The device behind the kit's Linking, Alert, Share, Vibration, AppState and AccessibilityInfo on
// NitroUI: what React Native's own modules do on iOS, for the host's device (see src/modules).

extension HybridHostKit {
  func openURL(url: String, listener: any Callback<Bool, Void>) throws {
    guard let target = URL(string: url) else {
      call(listener, false)
      return
    }
    UIApplication.shared.open(target) { opened in call(listener, opened) }
  }

  func canOpenURL(url: String) throws -> Bool {
    guard let target = URL(string: url) else { return false }
    return UIApplication.shared.canOpenURL(target)
  }

  func openSettings(listener: any Callback<Bool, Void>) throws {
    try openURL(url: UIApplication.openSettingsURLString, listener: listener)
  }

  func vibrate() throws {
    AudioServicesPlaySystemSound(kSystemSoundID_Vibrate)
  }

  func getAppState() throws -> AppStateName {
    AppStateRelay.current
  }

  func setAppStateListener(listener: (any Callback<AppStateName, Void>)?) throws {
    AppStateRelay.shared.listener = listener
  }

  func showAlert(request: AlertRequest, listener: any Callback<(Double, [String]), Void>) throws {
    let alert = UIAlertController(
      title: request.title, message: request.message, preferredStyle: .alert)
    let keyboard = Self.keyboard(request.keyboard)
    switch request.input {
    case .none:
      break
    case .plain, .secure:
      alert.addTextField { field in
        field.text = request.defaultValue
        field.keyboardType = keyboard
        field.isSecureTextEntry = request.input == .secure
      }
    case .login:
      alert.addTextField { field in
        field.text = request.defaultValue
        field.keyboardType = keyboard
      }
      alert.addTextField { field in field.isSecureTextEntry = true }
    }
    // As React Native: an alert with no buttons has an OK.
    let buttons = request.buttons.isEmpty ? ["OK"] : request.buttons
    for (index, text) in buttons.enumerated() {
      let style: UIAlertAction.Style =
        Double(index) == request.cancelIndex
        ? .cancel : Double(index) == request.destructiveIndex ? .destructive : .default
      let action = UIAlertAction(title: text, style: style) { [weak alert] _ in
        let values = alert?.textFields?.map { $0.text ?? "" } ?? []
        call(listener, (Double(index), values))
      }
      alert.addAction(action)
      if Double(index) == request.preferredIndex { alert.preferredAction = action }
    }
    if !present(alert) { call(listener, (-1, [])) }
  }

  func share(request: ShareRequest, listener: any Callback<(Bool, String), Void>) throws {
    var items: [Any] = []
    if let message = request.message { items.append(message) }
    if let url = request.url.flatMap(URL.init(string:)) { items.append(url) }
    // The subject, for mail, comes with the first item.
    if let subject = request.subject, let first = items.first {
      items[0] = SubjectedItem(first, subject: subject)
    }
    let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
    sheet.excludedActivityTypes = request.excluded.map(UIActivity.ActivityType.init(rawValue:))
    sheet.completionWithItemsHandler = { activity, completed, _, _ in
      call(listener, (completed, activity?.rawValue ?? ""))
    }
    if !present(sheet) { call(listener, (false, "")) }
  }

  func announce(text: String) throws {
    UIAccessibility.post(notification: .announcement, argument: text)
  }

  func getAccessibilitySetting(setting: AccessibilitySetting) throws -> Bool {
    AccessibilityRelay.value(of: setting)
  }

  func setAccessibilityListener(listener: (any Callback<(AccessibilitySetting, Bool), Void>)?)
    throws
  {
    AccessibilityRelay.shared.listener = listener
  }
}

/// Calls a listener from JavaScript, saying so if it throws rather than taking UIKit down with it.
func call<A>(_ listener: any Callback<A, Void>, _ arguments: A) {
  do {
    try listener.callSync(arguments)
  } catch {
    print("HostKit: a listener failed: \(error)")
  }
}

/// Presents `controller` over whatever the app shows now: its key window's top controller. On iPad
/// a share sheet is a popover, anchored at the bottom of the screen. Returns whether there was a
/// controller to present it over.
@discardableResult
func present(
  _ controller: UIViewController, animated: Bool = true, completion: (() -> Void)? = nil
) -> Bool {
  let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
  let windows = scenes.flatMap(\.windows)
  var top = (windows.first { $0.isKeyWindow } ?? windows.first)?.rootViewController
  while let presented = top?.presentedViewController { top = presented }
  guard let top else { return false }
  if let popover = controller.popoverPresentationController {
    popover.sourceView = top.view
    popover.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY, width: 0, height: 0)
  }
  top.present(controller, animated: animated, completion: completion)
  return true
}

/// Tells the host as the app becomes active, inactive or goes to the background.
final class AppStateRelay: NSObject {
  static let shared = AppStateRelay()
  var listener: (any Callback<AppStateName, Void>)?

  static var current: AppStateName {
    switch UIApplication.shared.applicationState {
    case .active: return .active
    case .background: return .background
    case .inactive: return .inactive
    @unknown default: return .active
    }
  }

  private override init() {
    super.init()
    let center = NotificationCenter.default
    let names: [Notification.Name] = [
      UIApplication.didBecomeActiveNotification, UIApplication.willResignActiveNotification,
      UIApplication.didEnterBackgroundNotification, UIApplication.willEnterForegroundNotification,
    ]
    for name in names {
      center.addObserver(self, selector: #selector(changed), name: name, object: nil)
    }
  }

  @objc private func changed() {
    guard let listener else { return }
    call(listener, Self.current)
  }
}

/// Tells the host as an accessibility setting changes.
final class AccessibilityRelay: NSObject {
  static let shared = AccessibilityRelay()
  var listener: (any Callback<(AccessibilitySetting, Bool), Void>)?

  private static let notifications: [(Notification.Name, AccessibilitySetting)] = [
    (UIAccessibility.voiceOverStatusDidChangeNotification, .screenreader),
    (UIAccessibility.reduceMotionStatusDidChangeNotification, .reducemotion),
    (UIAccessibility.invertColorsStatusDidChangeNotification, .invertcolors),
    (UIAccessibility.grayscaleStatusDidChangeNotification, .grayscale),
    (UIAccessibility.boldTextStatusDidChangeNotification, .boldtext),
    (UIAccessibility.reduceTransparencyStatusDidChangeNotification, .reducetransparency),
    (UIAccessibility.darkerSystemColorsStatusDidChangeNotification, .darkersystemcolors),
  ]

  static func value(of setting: AccessibilitySetting) -> Bool {
    switch setting {
    case .screenreader: return UIAccessibility.isVoiceOverRunning
    case .reducemotion: return UIAccessibility.isReduceMotionEnabled
    case .invertcolors: return UIAccessibility.isInvertColorsEnabled
    case .grayscale: return UIAccessibility.isGrayscaleEnabled
    case .boldtext: return UIAccessibility.isBoldTextEnabled
    case .reducetransparency: return UIAccessibility.isReduceTransparencyEnabled
    case .darkersystemcolors: return UIAccessibility.isDarkerSystemColorsEnabled
    }
  }

  private override init() {
    super.init()
    for (name, _) in Self.notifications {
      NotificationCenter.default.addObserver(
        self, selector: #selector(changed(_:)), name: name, object: nil)
    }
  }

  @objc private func changed(_ notification: Notification) {
    guard let listener,
      let setting = Self.notifications.first(where: { $0.0 == notification.name })?.1
    else { return }
    call(listener, (setting, Self.value(of: setting)))
  }
}

/// A share item that gives the share sheet a subject, which mail uses, as UIKit asks an item
/// source for one.
final class SubjectedItem: NSObject, UIActivityItemSource {
  private let item: Any
  private let subject: String

  init(_ item: Any, subject: String) {
    self.item = item
    self.subject = subject
  }

  func activityViewControllerPlaceholderItem(_: UIActivityViewController) -> Any { item }

  func activityViewController(
    _: UIActivityViewController, itemForActivityType _: UIActivity.ActivityType?
  ) -> Any? { item }

  func activityViewController(
    _: UIActivityViewController, subjectForActivityType _: UIActivity.ActivityType?
  ) -> String { subject }
}
