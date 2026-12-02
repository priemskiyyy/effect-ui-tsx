internal import Foundation
internal import NitroModules
internal import NitroUIRenderer
internal import ObjectiveC
internal import UIKit

// The kit's Modal on NitroUI: a NitroUI view controller, holding the modal's views, presented over
// the app as React Native's modal host presents its own.

private var modalKey: UInt8 = 0

extension HybridHostKit {
  func presentModal(
    controller: any HybridViewControllerSpec, style: ModalStyle, transition: ModalTransition,
    transparent: Bool, swipeable: Bool, shown: any Callback<(), Void>,
    closed: any Callback<(), Void>
  ) throws {
    guard let modal = (controller as? HybridViewController)?.viewController else { return }
    modal.modalPresentationStyle = transparent ? .overFullScreen : Self.presentation(style)
    modal.modalTransitionStyle = transition == .fade ? .crossDissolve : .coverVertical
    // As React Native: a sheet stays put unless the app lets it be swiped away.
    modal.isModalInPresentation = !swipeable
    if transparent { modal.view.backgroundColor = .clear }
    let relay = attached(to: modal, key: &modalKey) { ModalRelay() }
    relay.closed = closed
    modal.presentationController?.delegate = relay
    // With nothing to present over, the modal is as good as closed.
    if !present(modal, animated: transition != ModalTransition.none, completion: { call(shown, ()) }) {
      call(closed, ())
    }
  }

  func dismissModal(controller: any HybridViewControllerSpec, transition: ModalTransition) throws {
    guard let modal = (controller as? HybridViewController)?.viewController else { return }
    (objc_getAssociatedObject(modal, &modalKey) as? ModalRelay)?.closed = nil
    guard modal.presentingViewController != nil else { return }
    modal.dismiss(animated: transition != ModalTransition.none)
  }

  private static func presentation(_ style: ModalStyle) -> UIModalPresentationStyle {
    switch style {
    case .fullscreen: return .fullScreen
    case .pagesheet: return .pageSheet
    case .formsheet: return .formSheet
    case .overfullscreen: return .overFullScreen
    }
  }
}

/// Tells the host when the user swipes a sheet away: the app's Model closes the modal then, as
/// React Native's `onRequestClose` asks.
final class ModalRelay: NSObject, UIAdaptivePresentationControllerDelegate {
  var closed: (any Callback<(), Void>)?

  func presentationControllerDidDismiss(_: UIPresentationController) {
    guard let closed else { return }
    call(closed, ())
  }
}
