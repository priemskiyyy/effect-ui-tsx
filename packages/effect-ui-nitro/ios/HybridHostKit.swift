internal import Foundation
internal import NitroModules
internal import NitroUIRenderer
internal import ObjectiveC
internal import UIKit

/// What the Effect UI host asks of UIKit beyond NitroUI's own views. Each method takes a NitroUI
/// view and works on the UIKit view behind it.
final class HybridHostKit: HybridHostKitSpec {
  func setAccessibility(view: any HybridViewSpec, info: AccessibilityInfo) throws {
    // A switch is the UIKit switch in its view, as React Native's is: UI tests tap it by its id.
    let target: UIView = SwitchRelay.existing(on: view.view)?.control ?? view.view
    target.accessibilityIdentifier = info.identifier
    target.accessibilityHint = info.hint
    switch info.kind {
    case .inherit:
      // As UIKit made it, if the host had made it one element before.
      AccessibilityDefaults.restore(target)
      target.accessibilityLabel = info.label
      return
    case .container:
      AccessibilityDefaults.keep(target)
      target.isAccessibilityElement = false
      target.accessibilityLabel = info.label
      return
    case .element:
      break
    }
    AccessibilityDefaults.keep(target)
    target.isAccessibilityElement = true
    // A label of its own, or what its texts say, as React Native reads an accessible view.
    target.accessibilityLabel = info.label ?? Self.text(in: target)
    var traits: UIAccessibilityTraits = Self.traits(of: info.role)
    if info.disabled { traits.insert(.notEnabled) }
    if info.selected { traits.insert(.selected) }
    target.accessibilityTraits = traits
    target.accessibilityValue = Self.value(of: info.checked)
  }

  private static func traits(of role: String?) -> UIAccessibilityTraits {
    switch role {
    case "button", "checkbox", "switch", "radio", "togglebutton", "menuitem", "tab":
      return .button
    case "link": return .link
    case "header", "heading": return .header
    case "image", "img": return .image
    case "text": return .staticText
    case "adjustable": return .adjustable
    case "search", "searchbox": return .searchField
    default: return []
    }
  }

  private static func value(of checked: CheckedState) -> String? {
    switch checked {
    case .none: return nil
    case .checked: return "checked"
    case .unchecked: return "unchecked"
    case .mixed: return "mixed"
    }
  }

  // The texts of a view's labels, in order, as one label.
  private static func text(in view: UIView) -> String? {
    var parts: [String] = []
    func collect(_ view: UIView) {
      if let label = view as? UILabel, let text = label.text, !text.isEmpty { parts.append(text) }
      for child in view.subviews { collect(child) }
    }
    collect(view)
    return parts.isEmpty ? nil : parts.joined(separator: " ")
  }

  func setInputLook(input: any HybridTextInputSpec, look: InputLook) throws {
    let font = Typesetter.font(
      size: look.fontSize, weight: look.fontWeight, family: look.fontFamily, italic: false,
      tabularNumbers: false)
    let color = Typesetter.color(look.color)
    let alignment = Typesetter.alignment(look.align)
    let cursor = look.cursorColor.map(Typesetter.color)
    let target: UIView = input.view
    if let field = target as? UITextField {
      field.font = font
      field.textColor = color
      field.textAlignment = alignment
      if let cursor { field.tintColor = cursor }
      Self.applyKeyboard(look, to: field)
      // UIKit draws the placeholder from the field's font, in a color of its own unless told.
      let placeholder = field.placeholder ?? ""
      var attributes: [NSAttributedString.Key: Any] = [.font: font]
      if let placeholderColor = look.placeholderColor {
        attributes[.foregroundColor] = Typesetter.color(placeholderColor)
      }
      field.attributedPlaceholder = NSAttributedString(string: placeholder, attributes: attributes)
      return
    }
    if let text = target as? UITextView {
      text.font = font
      text.textColor = color
      text.textAlignment = alignment
      if let cursor { text.tintColor = cursor }
      Self.applyKeyboard(look, to: text)
    }
  }

  private static func applyKeyboard(_ look: InputLook, to field: UITextField) {
    field.returnKeyType = returnKey(look.returnKey)
    field.keyboardType = keyboard(look.keyboard)
    field.isSecureTextEntry = look.secure
    field.autocorrectionType = look.autoCorrect ? .default : .no
    field.autocapitalizationType = capitalization(look.autoCapitalize)
  }

  private static func applyKeyboard(_ look: InputLook, to text: UITextView) {
    text.returnKeyType = returnKey(look.returnKey)
    text.keyboardType = keyboard(look.keyboard)
    text.isSecureTextEntry = look.secure
    text.autocorrectionType = look.autoCorrect ? .default : .no
    text.autocapitalizationType = capitalization(look.autoCapitalize)
  }

  private static func returnKey(_ key: ReturnKey) -> UIReturnKeyType {
    switch key {
    case .standard: return .default
    case .done: return .done
    case .go: return .go
    case .next: return .next
    case .search: return .search
    case .send: return .send
    }
  }

  static func keyboard(_ kind: KeyboardKind) -> UIKeyboardType {
    switch kind {
    case .standard: return .default
    case .email: return .emailAddress
    case .number: return .numberPad
    case .decimal: return .decimalPad
    case .phone: return .phonePad
    case .url: return .URL
    }
  }

  private static func capitalization(_ value: Capitalize) -> UITextAutocapitalizationType {
    switch value {
    case .none: return .none
    case .sentences: return .sentences
    case .words: return .words
    case .characters: return .allCharacters
    }
  }

  func setInputListener(input: any HybridTextInputSpec, listener: (any Callback<InputEvent, Void>)?)
    throws
  {
    let target: UIView = input.view
    InputRelay.of(target).listener = listener
  }

  func setPanAxis(view: any HybridViewSpec, axis: PanAxis) throws {
    let target: UIView = view.view
    for case let pan as UIPanGestureRecognizer in target.gestureRecognizers ?? [] {
      AxisGate.attach(to: pan, axis: axis)
    }
  }

  func setRadialPattern(
    view: any HybridViewSpec, tileWidth: Double, tileHeight: Double, colors: [Double],
    radii: [Double]
  ) throws {
    let target: UIView = view.view
    guard !colors.isEmpty, tileWidth > 0, tileHeight > 0 else {
      target.backgroundColor = nil
      return
    }
    target.backgroundColor = Pattern.radial(
      width: tileWidth, height: tileHeight, colors: colors, radii: radii)
  }

  func setScrollKeyboard(scroll: any HybridScrollViewSpec, taps: KeyboardTaps, avoid: Bool) throws {
    guard let target = scroll.view as? UIScrollView else { return }
    KeyboardTapCloser.of(target).taps = taps
    KeyboardAvoider.of(target).setEnabled(avoid)
  }

  func setScrollListener(
    scroll: any HybridScrollViewSpec, phases: [ScrollPhase],
    listener: (any Callback<ScrollEvent, Void>)?
  ) throws {
    guard let target = scroll.view as? UIScrollView else { return }
    let relay = ScrollRelay.of(target)
    relay.phases = Set(phases)
    relay.listener = listener
  }

  func flashScrollIndicators(scroll: any HybridScrollViewSpec) throws {
    (scroll.view as? UIScrollView)?.flashScrollIndicators()
  }

  func focusAccessibility(view: any HybridViewSpec) throws {
    UIAccessibility.post(notification: .layoutChanged, argument: view.view)
  }

  func scrollTo(scroll: any HybridScrollViewSpec, x: Double, y: Double, animated: Bool) throws {
    guard let target = scroll.view as? UIScrollView else { return }
    let inset = target.adjustedContentInset
    let least = CGPoint(x: -inset.left, y: -inset.top)
    let most = CGPoint(
      x: max(least.x, target.contentSize.width + inset.right - target.bounds.width),
      y: max(least.y, target.contentSize.height + inset.bottom - target.bounds.height))
    let point = CGPoint(x: min(max(x, least.x), most.x), y: min(max(y, least.y), most.y))
    target.setContentOffset(point, animated: animated)
  }

  func setRefresh(scroll: any HybridScrollViewSpec, look: RefreshLook?) throws {
    guard let target = scroll.view as? UIScrollView else { return }
    guard let look else {
      RefreshRelay.detach(from: target)
      return
    }
    RefreshRelay.of(target).apply(look)
  }

  func setRefreshListener(scroll: any HybridScrollViewSpec, listener: (any Callback<(), Void>)?)
    throws
  {
    guard let target = scroll.view as? UIScrollView else { return }
    RefreshRelay.listen(on: target, listener)
  }

  func setSwitch(view: any HybridViewSpec, look: SwitchLook) throws -> ControlSize {
    let relay = SwitchRelay.of(view.view)
    relay.apply(look)
    let size = relay.control.intrinsicContentSize
    return ControlSize(width: size.width, height: size.height)
  }

  func setSwitchListener(view: any HybridViewSpec, listener: (any Callback<Bool, Void>)?) throws {
    SwitchRelay.of(view.view).listener = listener
  }

  func setActivityIndicator(view: any HybridViewSpec, look: IndicatorLook) throws {
    let target: UIView = view.view
    let spinner = attached(to: target, key: &spinnerKey) {
      centered(UIActivityIndicatorView(style: .medium), in: target)
    }
    spinner.style = look.large ? .large : .medium
    spinner.color = look.color.map(Typesetter.color)
    spinner.hidesWhenStopped = look.hidesWhenStopped
    if look.animating {
      spinner.startAnimating()
      return
    }
    spinner.stopAnimating()
  }
}

// One object of type `T` kept on `owner` for as long as the owner lives.
func attached<T: AnyObject>(
  to owner: AnyObject, key: UnsafeRawPointer, make: () -> T
) -> T {
  if let found = objc_getAssociatedObject(owner, key) as? T { return found }
  let made = make()
  objc_setAssociatedObject(owner, key, made, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
  return made
}

private var relayKey: UInt8 = 0
private var gateKey: UInt8 = 0
private var closerKey: UInt8 = 0
private var avoiderKey: UInt8 = 0
private var defaultsKey: UInt8 = 0

/// What UIKit made a view to VoiceOver, kept the first time the host makes it more, so it can go
/// back to it.
final class AccessibilityDefaults: NSObject {
  let isElement: Bool
  let traits: UIAccessibilityTraits
  let value: String?

  private init(_ view: UIView) {
    isElement = view.isAccessibilityElement
    traits = view.accessibilityTraits
    value = view.accessibilityValue
  }

  static func keep(_ view: UIView) {
    _ = attached(to: view, key: &defaultsKey) { AccessibilityDefaults(view) }
  }

  static func restore(_ view: UIView) {
    guard let kept = objc_getAssociatedObject(view, &defaultsKey) as? AccessibilityDefaults else {
      return
    }
    view.isAccessibilityElement = kept.isElement
    view.accessibilityTraits = kept.traits
    view.accessibilityValue = kept.value
  }
}
private var spinnerKey: UInt8 = 0

/// Tells the host when an input gains or loses focus, and when its return key is pressed. A
/// single-line field ends editing on return, as React Native's does by default.
final class InputRelay: NSObject {
  var listener: (any Callback<InputEvent, Void>)?

  static func of(_ view: UIView) -> InputRelay {
    attached(to: view, key: &relayKey) { InputRelay(view) }
  }

  private init(_ view: UIView) {
    super.init()
    if let control = view as? UIControl {
      control.addTarget(self, action: #selector(began), for: .editingDidBegin)
      control.addTarget(self, action: #selector(ended), for: .editingDidEnd)
      control.addTarget(self, action: #selector(returned), for: .editingDidEndOnExit)
      return
    }
    let center = NotificationCenter.default
    center.addObserver(
      self, selector: #selector(began), name: UITextView.textDidBeginEditingNotification,
      object: view)
    center.addObserver(
      self, selector: #selector(ended), name: UITextView.textDidEndEditingNotification,
      object: view)
  }

  @objc private func began() { send(.focus) }
  @objc private func ended() { send(.blur) }
  @objc private func returned() { send(.submit) }

  private func send(_ event: InputEvent) {
    guard let listener else { return }
    call(listener, event)
  }
}

/// Fails a pan that starts across its axis, so the scroll view it sits in takes that touch, and
/// keeps that scroll view from taking a touch along it.
final class AxisGate: NSObject, UIGestureRecognizerDelegate {
  var axis: PanAxis = .free

  static func attach(to pan: UIPanGestureRecognizer, axis: PanAxis) {
    let gate = attached(to: pan, key: &gateKey) { AxisGate() }
    gate.axis = axis
    pan.delegate = gate
  }

  // A scroll view around the pan waits for it to fail, so a drag along the pan's axis is always
  // the pan's. A drag across it fails the pan at once, and the scroll view takes it.
  func gestureRecognizer(
    _ recognizer: UIGestureRecognizer,
    shouldBeRequiredToFailBy other: UIGestureRecognizer
  ) -> Bool {
    guard axis != .free, let scroll = other.view as? UIScrollView,
      other === scroll.panGestureRecognizer, let view = recognizer.view
    else { return false }
    return view.isDescendant(of: scroll)
  }

  func gestureRecognizerShouldBegin(_ recognizer: UIGestureRecognizer) -> Bool {
    guard let pan = recognizer as? UIPanGestureRecognizer else { return true }
    let moved = pan.translation(in: pan.view)
    let speed = pan.velocity(in: pan.view)
    let x = abs(moved.x) + abs(speed.x) / 100
    let y = abs(moved.y) + abs(speed.y) / 100
    switch axis {
    case .free: return true
    case .x: return x > y
    case .y: return y > x
    }
  }
}

/// Closes the keyboard when a tap lands on the scroll view's content, as React Native's
/// `keyboardShouldPersistTaps` says: `never` on any tap, `handled` on a tap nothing else takes,
/// and `always` never. The tap still reaches the content.
final class KeyboardTapCloser: NSObject, UIGestureRecognizerDelegate {
  private weak var scroll: UIScrollView?
  private let tap = UITapGestureRecognizer()
  var taps: KeyboardTaps = .never {
    didSet { tap.isEnabled = taps != .always }
  }

  static func of(_ scroll: UIScrollView) -> KeyboardTapCloser {
    attached(to: scroll, key: &closerKey) { KeyboardTapCloser(scroll) }
  }

  private init(_ scroll: UIScrollView) {
    self.scroll = scroll
    super.init()
    tap.addTarget(self, action: #selector(tapped))
    tap.cancelsTouchesInView = false
    tap.delegate = self
    scroll.addGestureRecognizer(tap)
  }

  @objc private func tapped() {
    scroll?.endEditing(true)
  }

  func gestureRecognizer(_ recognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
    guard let scroll else { return false }
    var view = touch.view
    while let current = view, current !== scroll {
      if current is UIControl || current is UITextView { return false }
      if taps == .handled && handles(current) { return false }
      view = current.superview
    }
    return true
  }

  // A view handles a tap when it has a recognizer of its own, as a pressable does.
  private func handles(_ view: UIView) -> Bool {
    (view.gestureRecognizers ?? []).contains { $0 !== tap && $0.isEnabled }
  }

  func gestureRecognizer(
    _ recognizer: UIGestureRecognizer,
    shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer
  ) -> Bool {
    true
  }
}

/// Insets the scroll view by the keyboard's height over it, and scrolls a focused input inside it
/// above the keyboard, at the keyboard's own pace.
final class KeyboardAvoider: NSObject {
  private weak var scroll: UIScrollView?
  private var inset: CGFloat = 0
  private var isEnabled = false

  /// Turned off, it gives back the room it made for the keyboard.
  func setEnabled(_ enabled: Bool) {
    isEnabled = enabled
    if !enabled, inset != 0, let scroll { apply(0, in: scroll) }
  }

  static func of(_ scroll: UIScrollView) -> KeyboardAvoider {
    attached(to: scroll, key: &avoiderKey) { KeyboardAvoider(scroll) }
  }

  private init(_ scroll: UIScrollView) {
    self.scroll = scroll
    super.init()
    NotificationCenter.default.addObserver(
      self, selector: #selector(changed(_:)),
      name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
    NotificationCenter.default.addObserver(
      self, selector: #selector(changed(_:)), name: UIResponder.keyboardWillHideNotification,
      object: nil)
  }

  @objc private func changed(_ notification: Notification) {
    guard isEnabled, let scroll, let window = scroll.window else { return }
    let info = notification.userInfo ?? [:]
    // The keyboard's frame is in the screen's coordinates, the scroll view's in its window's.
    let screenEnd = (info[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect) ?? .zero
    let end = window.convert(screenEnd, from: window.screen.coordinateSpace)
    let hiding = notification.name == UIResponder.keyboardWillHideNotification
    let frame = scroll.convert(scroll.bounds, to: window)
    let overlap = hiding ? 0 : max(0, frame.maxY - end.minY)
    let duration = (info[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double) ?? 0.25
    let curve = (info[UIResponder.keyboardAnimationCurveUserInfoKey] as? Int) ?? 7
    let options = UIView.AnimationOptions(rawValue: UInt(curve) << 16)
    UIView.animate(withDuration: duration, delay: 0, options: [options, .beginFromCurrentState]) {
      self.apply(overlap, in: scroll)
    }
  }

  private func apply(_ overlap: CGFloat, in scroll: UIScrollView) {
    scroll.contentInset.bottom += overlap - inset
    scroll.verticalScrollIndicatorInsets.bottom += overlap - inset
    inset = overlap
    guard overlap > 0, let responder = Self.firstResponder(in: scroll) else { return }
    // Bring the input up to a little above the keyboard, if the keyboard covers it.
    let box = responder.convert(responder.bounds, to: scroll)
    let visible = scroll.bounds.height - scroll.adjustedContentInset.bottom
    let bottom = box.maxY + 16 - scroll.contentOffset.y
    guard bottom > visible else { return }
    let most = scroll.contentSize.height + scroll.adjustedContentInset.bottom - scroll.bounds.height
    let top = -scroll.adjustedContentInset.top
    let offset = min(most, max(top, scroll.contentOffset.y + bottom - visible))
    scroll.contentOffset.y = offset
  }

  private static func firstResponder(in view: UIView) -> UIView? {
    if view.isFirstResponder { return view }
    for child in view.subviews {
      if let found = firstResponder(in: child) { return found }
    }
    return nil
  }
}

/// Background colors that tile an image, drawn once for each look and size.
enum Pattern {
  private static var made: [String: UIColor] = [:]

  static func radial(width: Double, height: Double, colors: [Double], radii: [Double]) -> UIColor {
    let key = "\(width)x\(height)|\(colors)|\(radii)"
    if let found = made[key] { return found }
    let size = CGSize(width: width, height: height)
    let outer = CGFloat(radii.last ?? 1)
    let image = UIGraphicsImageRenderer(size: size).image { context in
      let cgColors = colors.map { Typesetter.color($0).cgColor } as CFArray
      let locations = radii.map { outer > 0 ? CGFloat($0) / outer : 0 }
      guard
        let gradient = CGGradient(
          colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: cgColors, locations: locations)
      else { return }
      let center = CGPoint(x: size.width / 2, y: size.height / 2)
      context.cgContext.drawRadialGradient(
        gradient, startCenter: center, startRadius: 0, endCenter: center, endRadius: outer,
        options: [])
    }
    let color = UIColor(patternImage: image)
    made[key] = color
    return color
  }
}
