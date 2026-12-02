internal import Foundation
internal import NitroLayout
internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// Text of several looks in one label. The layout measures it by its content, and it draws from
/// the top of its box, inside the padding and border its layout node reports.
final class HybridRichText: HybridRichTextSpec {
  typealias AllowedChildrenType = Never

  let view: RichTextView
  let layoutNode: LayoutNode
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  private let measurer: Measurer

  override init() throws {
    let label = RichTextView()
    view = label
    measurer = Measurer(label: label)
    layoutNode = LayoutNode()
    try super.init()
    // The node holds the measurer unretained; this view keeps it alive as long as the node.
    let context = Unmanaged.passUnretained(measurer).toOpaque()
    NLSetMeasureCallback(layoutNode.ref, context) { context, width, widthMode, height, heightMode in
      guard let context else { return NLSize(width: 0, height: 0) }
      let measurer = Unmanaged<Measurer>.fromOpaque(context).takeUnretainedValue()
      return measurer.measure(width, widthMode, height, heightMode)
    }
  }

  func setContent(runs: [TextRun], lineHeight: Double, align: RichTextAlign, numberOfLines: Double)
    throws
  {
    let lines = Int(numberOfLines)
    view.attributedText = Typesetter.paragraph(runs: runs, lineHeight: lineHeight, align: align)
    view.numberOfLines = max(0, lines)
    // Set after the text, which resets it: only a limited label truncates its last line.
    view.lineBreakMode = lines > 0 ? .byTruncatingTail : .byWordWrapping
    view.setNeedsDisplay()
    NLMarkDirty(layoutNode.ref)
  }

  func setFrame(frame: Frame) throws {
    let insets = NLGetInsets(layoutNode.ref)
    view.contentInsets = UIEdgeInsets(
      top: CGFloat(insets.top), left: CGFloat(insets.left), bottom: CGFloat(insets.bottom),
      right: CGFloat(insets.right))
    view.bounds.size = CGSize(width: frame.width, height: frame.height)
    view.center = CGPoint(x: frame.x + frame.width / 2, y: frame.y + frame.height / 2)
  }
}

/// Measures the label's text for the layout, in the space the layout offers.
final class Measurer {
  private let label: UILabel

  init(label: UILabel) {
    self.label = label
  }

  func measure(_ width: Float, _ widthMode: NLConstraintMode, _ height: Float, _ heightMode: NLConstraintMode)
    -> NLSize
  {
    let available = CGSize(
      width: widthMode == NLMeasureUndefined ? .greatestFiniteMagnitude : CGFloat(width),
      height: heightMode == NLMeasureUndefined ? .greatestFiniteMagnitude : CGFloat(height))
    let fitted = label.sizeThatFits(available)
    var measuredWidth = Float(ceil(fitted.width))
    var measuredHeight = Float(ceil(fitted.height))
    if widthMode == NLMeasureExactly { measuredWidth = width }
    if widthMode == NLMeasureAtMost { measuredWidth = min(measuredWidth, width) }
    if heightMode == NLMeasureExactly { measuredHeight = height }
    if heightMode == NLMeasureAtMost { measuredHeight = min(measuredHeight, height) }
    return NLSize(width: measuredWidth, height: measuredHeight)
  }
}

/// A label that draws its text from the top of its content box, as React Native's text does.
final class RichTextView: UILabel {
  var contentInsets: UIEdgeInsets = .zero {
    didSet {
      if contentInsets != oldValue { setNeedsDisplay() }
    }
  }

  override init(frame: CGRect) {
    super.init(frame: frame)
    numberOfLines = 0
    isUserInteractionEnabled = false
  }

  required init?(coder: NSCoder) {
    fatalError("RichTextView is made in code")
  }

  override func drawText(in rect: CGRect) {
    let box = rect.inset(by: contentInsets)
    let fitted = textRect(forBounds: box, limitedToNumberOfLines: numberOfLines)
    super.drawText(in: CGRect(x: box.minX, y: box.minY, width: box.width, height: fitted.height))
  }
}
