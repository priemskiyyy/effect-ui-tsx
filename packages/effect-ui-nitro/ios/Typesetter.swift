internal import CoreText
internal import UIKit

/// Fonts, colors and attributed strings from React Native's text style, as React Native's own text
/// views make them on iOS.
enum Typesetter {
  /// A 0xRRGGBBAA number as a color.
  static func color(_ rgba: Double) -> UIColor {
    let value = UInt32(truncatingIfNeeded: Int64(rgba))
    return UIColor(
      red: CGFloat((value >> 24) & 0xff) / 255,
      green: CGFloat((value >> 16) & 0xff) / 255,
      blue: CGFloat((value >> 8) & 0xff) / 255,
      alpha: CGFloat(value & 0xff) / 255)
  }

  /// CSS's 100 to 900 as UIKit's weights.
  static func weight(_ value: Double) -> UIFont.Weight {
    if value < 150 { return .ultraLight }
    if value < 250 { return .thin }
    if value < 350 { return .light }
    if value < 450 { return .regular }
    if value < 550 { return .medium }
    if value < 650 { return .semibold }
    if value < 750 { return .bold }
    if value < 850 { return .heavy }
    return .black
  }

  private static var fonts: [String: UIFont] = [:]

  /// The font for a style: the system font, or the face of `family` closest to `weight`.
  static func font(
    size: Double, weight value: Double, family: String?, italic: Bool, tabularNumbers: Bool
  ) -> UIFont {
    let key = "\(family ?? "")|\(size)|\(value)|\(italic)|\(tabularNumbers)"
    if let cached = fonts[key] { return cached }
    let target = weight(value)
    var font = family.flatMap { face(of: $0, size: CGFloat(size), weight: target, italic: italic) }
      ?? system(size: CGFloat(size), weight: target, italic: italic)
    if tabularNumbers {
      let features: [[UIFontDescriptor.FeatureKey: Int]] = [
        [.type: kNumberSpacingType, .selector: kMonospacedNumbersSelector]
      ]
      let descriptor = font.fontDescriptor.addingAttributes([.featureSettings: features])
      font = UIFont(descriptor: descriptor, size: CGFloat(size))
    }
    fonts[key] = font
    return font
  }

  private static func system(size: CGFloat, weight: UIFont.Weight, italic: Bool) -> UIFont {
    let font = UIFont.systemFont(ofSize: size, weight: weight)
    guard italic, let descriptor = font.fontDescriptor.withSymbolicTraits(.traitItalic) else {
      return font
    }
    return UIFont(descriptor: descriptor, size: size)
  }

  // A family's faces are ranked by how far their weight is from the one asked for, and a face
  // that isn't italic as asked counts as far off. A name that isn't a family may be a face's own.
  private static func face(of family: String, size: CGFloat, weight: UIFont.Weight, italic: Bool)
    -> UIFont?
  {
    let names = UIFont.fontNames(forFamilyName: family)
    if names.isEmpty { return UIFont(name: family, size: size) }
    let faces = names.compactMap { UIFont(name: $0, size: size) }
    return faces.min { distance($0, weight, italic) < distance($1, weight, italic) }
  }

  private static func distance(_ font: UIFont, _ weight: UIFont.Weight, _ italic: Bool) -> CGFloat {
    let traits = font.fontDescriptor.object(forKey: .traits) as? [UIFontDescriptor.TraitKey: Any]
    let own = (traits?[.weight] as? CGFloat) ?? 0
    let slanted = font.fontDescriptor.symbolicTraits.contains(.traitItalic)
    return abs(own - weight.rawValue) + (slanted == italic ? 0 : 10)
  }

  static func alignment(_ align: RichTextAlign) -> NSTextAlignment {
    switch align {
    case .auto: return .natural
    case .left: return .left
    case .center: return .center
    case .right: return .right
    case .justify: return .justified
    }
  }

  /// The runs as one paragraph. With a line height, each line is that tall and its text sits in
  /// the middle of it, as React Native places it.
  static func paragraph(runs: [TextRun], lineHeight: Double, align: RichTextAlign)
    -> NSAttributedString
  {
    let style = NSMutableParagraphStyle()
    style.alignment = alignment(align)
    style.lineBreakMode = .byWordWrapping
    if lineHeight > 0 {
      style.minimumLineHeight = CGFloat(lineHeight)
      style.maximumLineHeight = CGFloat(lineHeight)
    }
    let result = NSMutableAttributedString()
    var tallest: CGFloat = 0
    for run in runs {
      let font = font(
        size: run.fontSize, weight: run.fontWeight, family: run.fontFamily, italic: run.italic,
        tabularNumbers: run.tabularNumbers)
      tallest = max(tallest, font.lineHeight)
      let color = color(run.color)
      var attributes: [NSAttributedString.Key: Any] = [
        .font: font,
        .foregroundColor: color,
        .paragraphStyle: style,
      ]
      if run.letterSpacing != 0 { attributes[.kern] = run.letterSpacing }
      if run.underline {
        attributes[.underlineStyle] = NSUnderlineStyle.single.rawValue
        attributes[.underlineColor] = color
      }
      if run.strikethrough {
        attributes[.strikethroughStyle] = NSUnderlineStyle.single.rawValue
        attributes[.strikethroughColor] = color
      }
      result.append(NSAttributedString(string: run.text, attributes: attributes))
    }
    if lineHeight > 0 && CGFloat(lineHeight) >= tallest && result.length > 0 {
      let offset = (CGFloat(lineHeight) - tallest) / 2
      result.addAttribute(
        .baselineOffset, value: offset, range: NSRange(location: 0, length: result.length))
    }
    return result
  }
}
