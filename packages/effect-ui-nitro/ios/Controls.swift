internal import Foundation
internal import NitroModules
internal import ObjectiveC
internal import UIKit

// The UIKit controls and scroll view behavior HostKit adds to NitroUI's views: scroll events,
// pull to refresh, a switch and a spinner.

private var scrollKey: UInt8 = 0
private var refreshKey: UInt8 = 0
private var switchKey: UInt8 = 0

/// `child`, added to `parent` and kept at its center as the host lays `parent` out.
func centered<V: UIView>(_ child: V, in parent: UIView) -> V {
  child.translatesAutoresizingMaskIntoConstraints = false
  parent.addSubview(child)
  NSLayoutConstraint.activate([
    child.centerXAnchor.constraint(equalTo: parent.centerXAnchor),
    child.centerYAnchor.constraint(equalTo: parent.centerYAnchor),
  ])
  return child
}

/// Tells the host where a scroll view is as it scrolls, and as dragging and gliding begin and end,
/// as React Native's scroll events do. NitroUI's scroll views have no delegate of their own.
final class ScrollRelay: NSObject, UIScrollViewDelegate {
  var phases: Set<ScrollPhase> = []
  var listener: (any Callback<ScrollEvent, Void>)?

  static func of(_ scroll: UIScrollView) -> ScrollRelay {
    let relay = attached(to: scroll, key: &scrollKey) { ScrollRelay() }
    scroll.delegate = relay
    return relay
  }

  func scrollViewDidScroll(_ scroll: UIScrollView) { send(.scroll, scroll) }
  func scrollViewWillBeginDragging(_ scroll: UIScrollView) { send(.begindrag, scroll) }
  func scrollViewDidEndDragging(_ scroll: UIScrollView, willDecelerate _: Bool) {
    send(.enddrag, scroll)
  }
  func scrollViewWillBeginDecelerating(_ scroll: UIScrollView) { send(.momentumbegin, scroll) }
  func scrollViewDidEndDecelerating(_ scroll: UIScrollView) { send(.momentumend, scroll) }
  // As React Native: an animated scrollTo ends as gliding does.
  func scrollViewDidEndScrollingAnimation(_ scroll: UIScrollView) { send(.momentumend, scroll) }

  private func send(_ phase: ScrollPhase, _ scroll: UIScrollView) {
    guard let listener, phases.contains(phase) else { return }
    let event = ScrollEvent(
      phase: phase, x: scroll.contentOffset.x, y: scroll.contentOffset.y,
      contentWidth: scroll.contentSize.width, contentHeight: scroll.contentSize.height,
      width: scroll.bounds.width, height: scroll.bounds.height)
    do {
      try listener.callSync(event)
    } catch {
      print("HostKit: a scroll view's listener failed: \(error)")
    }
  }
}

/// A scroll view's pull-to-refresh control. Its `refreshing` is the host's: a pull shows the
/// spinner and tells the host, and the spinner stays until the host says it's done.
final class RefreshRelay: NSObject {
  let control = UIRefreshControl()
  private var listener: (any Callback<(), Void>)?

  static func of(_ scroll: UIScrollView) -> RefreshRelay {
    let relay = attached(to: scroll, key: &refreshKey) { RefreshRelay() }
    if scroll.refreshControl !== relay.control { scroll.refreshControl = relay.control }
    return relay
  }

  static func detach(from scroll: UIScrollView) {
    guard let relay = objc_getAssociatedObject(scroll, &refreshKey) as? RefreshRelay else {
      return
    }
    relay.control.endRefreshing()
    if scroll.refreshControl === relay.control { scroll.refreshControl = nil }
  }

  private override init() {
    super.init()
    control.addTarget(self, action: #selector(pulled), for: .valueChanged)
  }

  func apply(_ look: RefreshLook, listener: (any Callback<(), Void>)?) {
    self.listener = listener
    control.tintColor = look.tintColor.map(Typesetter.color)
    control.attributedTitle = look.title.map { title in
      NSAttributedString(
        string: title,
        attributes: look.titleColor.map { [.foregroundColor: Typesetter.color($0)] } ?? [:])
    }
    control.bounds.origin.y = -look.offset
    guard look.refreshing != control.isRefreshing else { return }
    guard look.refreshing else {
      control.endRefreshing()
      return
    }
    control.beginRefreshing()
    // As React Native: refreshing that starts from the app shows the spinner, if the content is
    // at its top.
    guard let scroll = control.superview as? UIScrollView,
      scroll.contentOffset.y <= -scroll.adjustedContentInset.top
    else { return }
    scroll.setContentOffset(
      CGPoint(x: scroll.contentOffset.x, y: -scroll.adjustedContentInset.top), animated: true)
  }

  @objc private func pulled() {
    guard let listener else { return }
    do {
      try listener.callSync(())
    } catch {
      print("HostKit: a refresh control's listener failed: \(error)")
    }
  }
}

/// A UIKit switch, centered in a NitroUI view. A toggle tells the host the state the user asked
/// for; the switch shows the host's state from the next `apply`.
final class SwitchRelay: NSObject {
  let control = UISwitch()
  private var listener: (any Callback<Bool, Void>)?

  static func of(_ view: UIView) -> SwitchRelay {
    attached(to: view, key: &switchKey) { SwitchRelay(view) }
  }

  static func existing(on view: UIView) -> SwitchRelay? {
    objc_getAssociatedObject(view, &switchKey) as? SwitchRelay
  }

  private init(_ view: UIView) {
    super.init()
    _ = centered(control, in: view)
    control.addTarget(self, action: #selector(toggled), for: .valueChanged)
  }

  func apply(_ look: SwitchLook, listener: (any Callback<Bool, Void>)?) {
    self.listener = listener
    if control.isOn != look.on { control.setOn(look.on, animated: control.window != nil) }
    control.isEnabled = !look.disabled
    control.thumbTintColor = look.thumbColor.map(Typesetter.color)
    control.onTintColor = look.onColor.map(Typesetter.color)
    // React Native's `trackColor.false` on iOS: the track's outline while off.
    control.tintColor = look.offColor.map(Typesetter.color)
  }

  @objc private func toggled() {
    guard let listener else { return }
    do {
      try listener.callSync(control.isOn)
    } catch {
      print("HostKit: a switch's listener failed: \(error)")
    }
  }
}
